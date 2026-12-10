package com.shopflick.order;

import com.shopflick.auth.User;
import com.shopflick.auth.UserAdminService;
import com.shopflick.auth.UserDto;
import com.shopflick.catalog.CatalogService;
import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.common.LikeEscaper;
import com.shopflick.common.PageResponse;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** R1–R3: admins see every order and move it through its statuses (F9). The admin controller calls this. */
@Service
@Transactional(readOnly = true)
public class OrderAdminService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 50;
    public static final int MAX_QUERY_LENGTH = 100;

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
    private static final Sort OLDEST_FIRST = Sort.by(Sort.Order.asc("createdAt"), Sort.Order.asc("id"));

    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final UserAdminService users;
    private final CatalogService catalog;
    private final Clock clock;

    public OrderAdminService(OrderRepository orders, OrderItemRepository orderItems, UserAdminService users,
            CatalogService catalog, Clock clock) {
        this.orders = orders;
        this.orderItems = orderItems;
        this.users = users;
        this.catalog = catalog;
        this.clock = clock;
    }

    /**
     * R1 (F9-AC1, F9-AC2, F9-AC7): newest first unless {@code oldestFirst}; {@code statuses} empty means all;
     * {@code q} matches part of the order number, the shipping email or the customer's account email.
     */
    public PageResponse<AdminOrderSummaryDto> list(Collection<OrderStatus> statuses, String q, boolean oldestFirst,
            int page, int size) {
        String text = q == null ? "" : q.strip();
        String pattern = text.isEmpty() ? null : LikeEscaper.contains(text);
        // An empty value (`?status=` or a trailing comma) binds to null: it means no filter, not an error.
        Set<OrderStatus> wanted = statuses.stream().filter(Objects::nonNull).collect(Collectors.toUnmodifiableSet());
        Page<Order> found = orders.findAll(matching(wanted, pattern),
                PageRequest.of(page, size, oldestFirst ? OLDEST_FIRST : NEWEST_FIRST));

        List<Long> ids = found.getContent().stream().map(Order::getId).toList();
        Map<Long, List<OrderItemDto>> previews = ids.isEmpty() ? Map.of()
                : orderItems.findByOrderIds(ids).stream().collect(Collectors.groupingBy(OrderItem::getOrderId,
                        Collectors.mapping(OrderService::toItem, Collectors.toList())));
        Map<Long, UserDto> customers = users.contacts(
                found.getContent().stream().map(Order::getUserId).collect(Collectors.toSet()));

        return PageResponse.of(found, order -> new AdminOrderSummaryDto(order.getId(), order.getNumber(),
                order.getStatus(), order.getCreatedAt(), order.getItemCount(), order.getTotal(),
                OrderService.firstItems(previews.getOrDefault(order.getId(), List.of())),
                customer(order.getUserId(), customers), order.getShipping().getCity(),
                order.getShipping().getPincode()));
    }

    /** R2 (F9-AC3). */
    public AdminOrderDetailDto detail(long id) {
        return toAdminDetail(find(id));
    }

    /**
     * R3 (F9-AC4…6): the version must be the one the admin saw, and {@link OrderStatusPolicy} must
     * allow the move. Cancelling returns the stock in the same transaction.
     */
    @Transactional
    public AdminOrderDetailDto changeStatus(long adminId, long id, OrderStatus to, long version) {
        Order order = find(id);
        if (order.getVersion() != version) {
            throw ApiException.conflict(ErrorCode.CONCURRENT_UPDATE,
                    "This order changed while you were looking at it. Reload it and try again.");
        }
        if (!OrderStatusPolicy.canTransition(order.getStatus(), to, Actor.ADMIN)) {
            throw ApiException.conflict(ErrorCode.INVALID_STATUS_TRANSITION,
                    "An order that is " + order.getStatus() + " cannot become " + to + ".")
                    .with("status", order.getStatus());
        }
        Instant now = clock.instant();
        if (to == OrderStatus.CANCELLED) {
            order.getItems().stream()
                    .sorted(Comparator.comparing(OrderItem::getProductId))
                    .forEach(item -> catalog.returnStock(item.getProductId(), item.getQuantity(), now));
        }
        order.changeStatus(to, Actor.ADMIN, adminId, now);
        orders.flush();
        return toAdminDetail(order);
    }

    private Order find(long id) {
        return orders.findWithItemsById(id).orElseThrow(() -> ApiException.notFound("Order"));
    }

    private AdminOrderDetailDto toAdminDetail(Order order) {
        OrderDetailDto d = OrderService.toDetail(order);
        Map<Long, UserDto> customers = users.contacts(List.of(order.getUserId()));
        List<OrderStatus> allowed = Arrays.stream(OrderStatus.values())
                .filter(to -> OrderStatusPolicy.canTransition(order.getStatus(), to, Actor.ADMIN))
                .toList();
        return new AdminOrderDetailDto(d.id(), d.number(), d.status(), d.createdAt(), d.itemCount(), d.total(),
                d.items(), d.shipping(), d.subtotal(), d.fee(), d.feeLabel(), d.estimatedDelivery(), d.history(),
                customer(order.getUserId(), customers), order.getVersion(), allowed);
    }

    private static CustomerDto customer(long userId, Map<Long, UserDto> customers) {
        UserDto user = customers.get(userId);
        return user == null ? new CustomerDto(userId, null, null) : new CustomerDto(userId, user.name(), user.email());
    }

    private static Specification<Order> matching(Set<OrderStatus> statuses, String pattern) {
        return (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (!statuses.isEmpty()) {
                where.add(root.get("status").in(statuses));
            }
            if (pattern != null) {
                Subquery<Long> accounts = query.subquery(Long.class);
                var user = accounts.from(User.class);
                accounts.select(user.get("id"))
                        .where(cb.like(cb.lower(user.get("email")), pattern, LikeEscaper.ESCAPE));
                where.add(cb.or(
                        cb.like(cb.lower(root.get("number")), pattern, LikeEscaper.ESCAPE),
                        cb.like(cb.lower(root.get("shipping").get("email")), pattern, LikeEscaper.ESCAPE),
                        root.get("userId").in(accounts)));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
    }
}
