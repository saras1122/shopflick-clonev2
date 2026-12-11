package com.shopflick.cart;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.catalog.CatalogService;
import com.shopflick.catalog.Product;
import com.shopflick.catalog.ProductSummaryDto;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** A shopper's server-side cart (F4). Every rule is checked here, never in the browser. */
@Service
@Transactional
public class CartService {

    private final CartItemRepository items;
    private final CatalogService catalog;
    private final Clock clock;

    public CartService(CartItemRepository items, CatalogService catalog, Clock clock) {
        this.items = items;
        this.catalog = catalog;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public CartDto cart(long userId) {
        return toDto(items.findCart(userId));
    }

    /** K2: unknown or archived → 404; stock 0 → OUT_OF_STOCK; already there → CART_ITEM_EXISTS (F4-AC3, F4-AC13). */
    public CartDto add(long userId, long productId) {
        Product product = catalog.requireActiveProduct(productId);
        if (product.getStock() <= 0) {
            throw new ApiException(ErrorCode.OUT_OF_STOCK, "This product is out of stock.");
        }
        if (items.existsByUserIdAndProductId(userId, productId)) {
            throw alreadyInCart();
        }
        // saveAndFlush: a simultaneous add hits uk_cart_items_user_product here and maps to CART_ITEM_EXISTS.
        items.saveAndFlush(new CartItem(userId, product, clock.instant()));
        return cart(userId);
    }

    /**
     * O6 "Buy again" (F15-AC2…AC4): adds every line {@link BuyAgainPolicy} allows, at today's price, and
     * reports the rest. The caller holds the per-user lock, so two calls never both add a product. A K2 add
     * racing past the lock hits {@code uk_cart_items_user_product}: that is CART_ITEM_EXISTS, and the
     * caller's transaction rolls every insert back.
     */
    public BuyAgainResultDto addAll(long userId, List<BuyAgainLine> lines) {
        Set<Long> inCart = items.findCart(userId).stream()
                .map(item -> item.getProduct().getId())
                .collect(Collectors.toCollection(HashSet::new));
        Map<Long, Product> products = catalog.productsById(
                lines.stream().map(BuyAgainLine::productId).collect(Collectors.toSet()));
        Instant now = clock.instant();
        List<BuyAgainAddedDto> added = new ArrayList<>();
        List<BuyAgainSkippedDto> skipped = new ArrayList<>();
        for (BuyAgainLine line : lines) {
            Product product = products.get(line.productId());
            BuyAgainPolicy.Decision decision = BuyAgainPolicy.decide(line.requested(),
                    product == null ? 0 : product.getStock(), product == null || product.isArchived(),
                    inCart.contains(line.productId()));
            if (!decision.added()) {
                skipped.add(new BuyAgainSkippedDto(line.productId(), line.name(), line.requested(), decision.skip()));
                continue;
            }
            try {
                items.saveAndFlush(new CartItem(userId, product, decision.quantity(), now));
            } catch (DataIntegrityViolationException e) {
                throw new ApiException(ErrorCode.CART_ITEM_EXISTS,
                        "One of these products was just added to your cart. Nothing was added; please try again.");
            }
            inCart.add(line.productId());
            added.add(new BuyAgainAddedDto(line.productId(), line.name(), line.requested(), decision.quantity()));
        }
        return new BuyAgainResultDto(cart(userId), added, skipped);
    }

    /** K3: 1–99 is checked by validation; more than the stock is INSUFFICIENT_STOCK (F4-AC5). */
    public CartDto updateQuantity(long userId, long itemId, int quantity) {
        CartItem item = owned(userId, itemId);
        Product product = item.getProduct();
        int available = product.isArchived() ? 0 : product.getStock();
        if (quantity > available) {
            throw new ApiException(ErrorCode.INSUFFICIENT_STOCK,
                    available == 0 ? "This product is no longer available." : "Only " + available + " left in stock.")
                    .with("available", available);
        }
        item.changeQuantity(quantity, clock.instant());
        items.flush();
        return cart(userId);
    }

    /** K4. */
    public void remove(long userId, long itemId) {
        items.delete(owned(userId, itemId));
    }

    /** For checkout: this shopper's lines with their products and categories, oldest first. */
    public List<CartItem> linesForCheckout(long userId) {
        return items.findCart(userId);
    }

    /** After checkout: empties only this shopper's cart (F5-AC6). */
    public void clear(long userId) {
        items.deleteByUser(userId);
    }

    /** Another user's line, or an unknown one, is a 404 so ids reveal nothing (F4-AC8). */
    private CartItem owned(long userId, long itemId) {
        return items.findByIdAndUserId(itemId, userId).orElseThrow(() -> ApiException.notFound("Cart item"));
    }

    static ApiException alreadyInCart() {
        return new ApiException(ErrorCode.CART_ITEM_EXISTS, "This product is already in your cart.");
    }

    private CartDto toDto(List<CartItem> lines) {
        Map<Long, ProductSummaryDto> summaries = catalog.summaries(lines.stream().map(CartItem::getProduct).toList());
        List<CartTotals.Line> totals = lines.stream().map(CartService::totalsLine).toList();
        List<CartLineDto> dtos = new ArrayList<>();
        for (int i = 0; i < lines.size(); i++) {
            CartItem item = lines.get(i);
            CartTotals.Line line = totals.get(i);
            dtos.add(new CartLineDto(item.getId(), summaries.get(item.getProduct().getId()), line.unitPrice(),
                    line.quantity(), line.lineTotal(), line.available(), line.availableStock()));
        }
        return new CartDto(dtos, CartTotals.totalQuantity(totals), CartTotals.subtotal(totals));
    }

    private static CartTotals.Line totalsLine(CartItem item) {
        Product p = item.getProduct();
        return new CartTotals.Line(p.getSellingPrice(), item.getQuantity(), p.getStock(), p.isArchived());
    }
}
