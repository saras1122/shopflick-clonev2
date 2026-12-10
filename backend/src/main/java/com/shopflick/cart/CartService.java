package com.shopflick.cart;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.catalog.CatalogService;
import com.shopflick.catalog.Product;
import com.shopflick.catalog.ProductSummaryDto;
import java.time.Clock;
import java.util.List;
import java.util.Map;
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

    /** Whether this shopper's cart already holds the product (the wishlist's move, F13-AC9). Read-only. */
    @Transactional(readOnly = true)
    public boolean contains(long userId, long productId) {
        return items.existsByUserIdAndProductId(userId, productId);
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
        List<CartLineDto> dtos = new java.util.ArrayList<>();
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
