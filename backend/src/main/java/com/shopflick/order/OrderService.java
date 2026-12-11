package com.shopflick.order;

import com.shopflick.cart.BuyAgainLine;
import com.shopflick.cart.BuyAgainResultDto;
import com.shopflick.cart.CartDto;
import com.shopflick.cart.CartItem;
import com.shopflick.cart.CartService;
import com.shopflick.catalog.CatalogService;
import com.shopflick.catalog.Product;
import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.common.PageResponse;
import com.shopflick.config.AppProperties;
import com.shopflick.media.ImageService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Checkout and a shopper's orders (F5, F6). Every amount and every stock change is decided here. */
@Service
@Transactional
public class OrderService {

    public static final int DEFAULT_PAGE_SIZE = 10;
    public static final int MAX_PAGE_SIZE = 50;
    private static final int PREVIEW_ITEMS = 2;

    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final CartService cart;
    private final CatalogService catalog;
    private final OrderProperties properties;
    private final AppProperties app;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public OrderService(OrderRepository orders, OrderItemRepository orderItems, CartService cart,
            CatalogService catalog, OrderProperties properties, AppProperties app, Clock clock,
            ApplicationEventPublisher events) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.cart = cart;
        this.catalog = catalog;
        this.properties = properties;
        this.app = app;
        this.clock = clock;
        this.events = events;
    }

    /** O1: the cart priced as an order would be, the delivery date and the store contact (F5-AC1…3). */
    @Transactional(readOnly = true)
    public CheckoutPreviewDto preview(long userId) {
        CartDto current = cart.cart(userId);
        PricingPolicy.Pricing pricing = PricingPolicy.price(current.items().stream()
                .map(line -> new PricingPolicy.Line(line.unitPrice(), line.quantity()))
                .toList(), properties.flatFee());
        OrderProperties.StoreContact contact = properties.storeContact();
        return new CheckoutPreviewDto(current.items(), pricing.itemCount(), pricing.subtotal(), pricing.fee(),
                properties.feeLabel(), pricing.total(), estimatedDelivery(clock.instant()),
                new StoreContactDto(contact.address(), contact.email(), contact.phones()));
    }

    /**
     * O2, all or nothing (Q1, ARCHITECTURE §3.3): lock the shopper, check the cart, take stock line by line
     * in product order, then write the order and empty only this shopper's cart. Any problem throws, and
     * the transaction rolls every stock change back.
     */
    public OrderDetailDto placeOrder(long userId, ShippingRequest shipping) {
        orders.lockUser(userId);
        List<CartItem> lines = cart.linesForCheckout(userId);
        if (lines.isEmpty()) {
            throw ApiException.conflict(ErrorCode.CART_EMPTY, "Your cart is empty.");
        }
        for (CartItem line : lines) {
            Product product = line.getProduct();
            if (product.isArchived()) {
                throw ApiException.conflict(ErrorCode.PRODUCT_UNAVAILABLE,
                        product.getName() + " is no longer available. Remove it from your cart to continue.")
                        .with("productId", product.getId());
            }
        }

        Instant now = clock.instant();
        List<CartItem> byProduct = lines.stream()
                .sorted(Comparator.comparing((CartItem line) -> line.getProduct().getId()))
                .toList();
        List<Map<String, Object>> shortages = new ArrayList<>();
        for (CartItem line : byProduct) {
            Product product = line.getProduct();
            if (!catalog.takeStock(product.getId(), line.getQuantity(), now)) {
                Map<String, Object> shortage = new LinkedHashMap<>();
                shortage.put("productId", product.getId());
                shortage.put("name", product.getName());
                shortage.put("requested", line.getQuantity());
                shortage.put("available", catalog.currentStock(product.getId()));
                shortages.add(shortage);
            }
        }
        if (!shortages.isEmpty()) {
            throw ApiException.conflict(ErrorCode.INSUFFICIENT_STOCK,
                    "Some items in your cart are no longer available in the requested quantity.")
                    .with("lines", shortages);
        }

        Map<Long, UUID> images = catalog.firstImageIds(lines.stream().map(CartItem::getProduct).toList());
        List<OrderItem> items = lines.stream().map(line -> {
            Product product = line.getProduct();
            return new OrderItem(product.getId(), product.getName(), product.getCategory().getSlug(),
                    images.get(product.getId()), product.getSellingPrice(), line.getQuantity());
        }).toList();
        PricingPolicy.Pricing pricing = PricingPolicy.price(items.stream()
                .map(item -> new PricingPolicy.Line(item.getUnitPrice(), item.getQuantity()))
                .toList(), properties.flatFee());
        String number = OrderNumberGenerator.format(now, app.businessZone(), orders.nextNumber());
        Shipping to = new Shipping(shipping.fullName(), shipping.email(), shipping.mobile(), shipping.address(),
                shipping.pincode(), shipping.city());
        Order order = orders.save(new Order(number, userId, to, pricing, properties.feeLabel(),
                estimatedDelivery(now), items, now));

        cart.clear(userId);
        events.publishEvent(new OrderPlacedEvent(order.getId(), number, to.getEmail(), to.getFullName(),
                order.getTotal(), order.getEstimatedDelivery()));
        return toDetail(order);
    }

    /** O3: one tab of the shopper's orders, newest first (F6-AC1, F6-AC2, F6-AC8). */
    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryDto> list(long userId, String tab, int page, int size) {
        OrderTab which = OrderTab.parse(tab);
        Page<Order> found = orders.findByUserIdAndStatusIn(userId, which.statuses(),
                PageRequest.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))));
        List<Long> ids = found.getContent().stream().map(Order::getId).toList();
        Map<Long, List<OrderItemDto>> previews = ids.isEmpty() ? Map.of()
                : orderItems.findByOrderIds(ids).stream().collect(Collectors.groupingBy(OrderItem::getOrderId,
                        Collectors.mapping(OrderService::toItem, Collectors.toList())));
        return PageResponse.of(found, order -> new OrderSummaryDto(order.getId(), order.getNumber(),
                order.getStatus(), order.getCreatedAt(), order.getItemCount(), order.getTotal(),
                firstItems(previews.getOrDefault(order.getId(), List.of()))));
    }

    /** O4: one of the shopper's own orders; anyone else's is a 404 (F6-AC7). */
    @Transactional(readOnly = true)
    public OrderDetailDto detail(long userId, long orderId) {
        return toDetail(owned(userId, orderId));
    }

    /** O5: a PENDING order becomes CANCELLED and its stock goes back, in one transaction (F6-AC6). */
    public OrderDetailDto cancel(long userId, long orderId) {
        Order order = owned(userId, orderId);
        if (!OrderStatusPolicy.shopperCanCancel(order.getStatus())) {
            throw ApiException.conflict(ErrorCode.ORDER_NOT_CANCELLABLE,
                    "This order can no longer be cancelled.").with("status", order.getStatus());
        }
        Instant now = clock.instant();
        order.getItems().stream()
                .sorted(Comparator.comparing(OrderItem::getProductId))
                .forEach(item -> catalog.returnStock(item.getProductId(), item.getQuantity(), now));
        order.changeStatus(OrderStatus.CANCELLED, Actor.SHOPPER, userId, now);
        orders.flush();
        return toDetail(order);
    }

    /**
     * O6 "Buy again" (F15): puts every line of one of the shopper's own orders, in any status, that can still
     * be bought back in the cart at today's price. It runs under the checkout lock, so it is serialised with
     * checkout and with other buy-again calls (F15-AC4). Stock is only read, never reserved.
     */
    public BuyAgainResultDto buyAgain(long userId, long orderId) {
        Order order = owned(userId, orderId);
        orders.lockUser(userId);
        List<BuyAgainLine> lines = order.getItems().stream()
                .map(item -> new BuyAgainLine(item.getProductId(), item.getProductName(), item.getQuantity()))
                .toList();
        return cart.addAll(userId, lines);
    }

    private Order owned(long userId, long orderId) {
        return orders.findWithItemsByIdAndUserId(orderId, userId).orElseThrow(() -> ApiException.notFound("Order"));
    }

    private LocalDate estimatedDelivery(Instant now) {
        return DeliveryEstimator.estimate(now, app.businessZone(), properties.deliveryDays());
    }

    static OrderDetailDto toDetail(Order order) {
        List<OrderItemDto> items = order.getItems().stream().map(OrderService::toItem).toList();
        Shipping s = order.getShipping();
        List<StatusChangeDto> history = order.getHistory().stream()
                .map(h -> new StatusChangeDto(h.getFromStatus(), h.getToStatus(), h.getChangedAt(), h.getActor()))
                .toList();
        return new OrderDetailDto(order.getId(), order.getNumber(), order.getStatus(), order.getCreatedAt(),
                order.getItemCount(), order.getTotal(), firstItems(items), items,
                new ShippingDto(s.getFullName(), s.getEmail(), s.getMobile(), s.getAddress(), s.getPincode(),
                        s.getCity()),
                order.getSubtotal(), order.getFee(), order.getFeeLabel(), order.getEstimatedDelivery(), history,
                OrderStatusPolicy.shopperCanCancel(order.getStatus()));
    }

    static List<OrderItemDto> firstItems(List<OrderItemDto> items) {
        return items.subList(0, Math.min(PREVIEW_ITEMS, items.size()));
    }

    static OrderItemDto toItem(OrderItem item) {
        return new OrderItemDto(item.getProductId(), item.getProductName(), item.getCategorySlug(),
                item.getImageId() == null ? null : ImageService.url(item.getImageId()), item.getUnitPrice(),
                item.getQuantity(), item.getLineTotal());
    }
}
