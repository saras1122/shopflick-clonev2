package com.shopflick.wishlist;

import com.shopflick.cart.CartDto;
import com.shopflick.cart.CartService;
import com.shopflick.catalog.CatalogService;
import com.shopflick.catalog.Product;
import com.shopflick.catalog.ProductSummaryDto;
import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.common.PageResponse;
import java.time.Clock;
import java.util.Map;
import java.util.Optional;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** A shopper's server-side wishlist (F13). The server decides what can be saved, the cap and the move. */
@Service
@Transactional
public class WishlistService {

    /** The cap (F13-AC4). Count-then-insert makes it a soft cap under a simultaneous save (spec risk, accepted). */
    public static final int MAX_ITEMS = 100;
    public static final int DEFAULT_PAGE_SIZE = 24;
    public static final int MAX_PAGE_SIZE = 100;

    private final WishlistItemRepository items;
    private final CatalogService catalog;
    private final CartService cart;
    private final Clock clock;

    public WishlistService(WishlistItemRepository items, CatalogService catalog, CartService cart, Clock clock) {
        this.items = items;
        this.catalog = catalog;
        this.cart = cart;
        this.clock = clock;
    }

    /** W1: newest saved first; archived products stay listed with {@code available=false} (F13-AC6). */
    @Transactional(readOnly = true)
    public PageResponse<WishlistItemDto> list(long userId, int page, int size) {
        Page<WishlistItem> result = items.findPage(userId, PageRequest.of(page, size));
        Map<Long, ProductSummaryDto> summaries =
                catalog.summaries(result.getContent().stream().map(WishlistItem::getProduct).toList());
        return PageResponse.of(result, item -> new WishlistItemDto(summaries.get(item.getProduct().getId()),
                item.getCreatedAt(), !item.getProduct().isArchived()));
    }

    /** W2 (F13-AC7). */
    @Transactional(readOnly = true)
    public WishlistIdsDto ids(long userId) {
        return new WishlistIdsDto(items.findProductIds(userId, PageRequest.of(0, MAX_ITEMS)));
    }

    /**
     * W3: unknown, malformed or archived → 404; out of stock is fine (F13-AC3); full → WISHLIST_FULL (F13-AC4);
     * already saved → nothing to do (F13-AC2).
     *
     * <p>Runs without an outer transaction on purpose: each repository call commits on its own, so the insert
     * that loses a race to {@code uk_wishlist_items_user_product} rolls back only itself and can be caught here
     * and answered as the idempotent 204 it is, instead of leaving a rollback-only transaction behind (a 500).
     */
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public void save(long userId, String productId) {
        Product product = parseId(productId).map(catalog::requireActiveProduct).orElseThrow(WishlistService::productNotFound);
        if (items.existsByUserIdAndProductId(userId, product.getId())) {
            return;
        }
        if (items.countByUserId(userId) >= MAX_ITEMS) {
            throw new ApiException(ErrorCode.WISHLIST_FULL, "Your wishlist is full (" + MAX_ITEMS + " items).")
                    .with("max", MAX_ITEMS);
        }
        try {
            items.saveAndFlush(new WishlistItem(userId, product, clock.instant()));
        } catch (DataIntegrityViolationException race) {
            if (!items.existsByUserIdAndProductId(userId, product.getId())) {
                throw race;
            }
        }
    }

    /** W4: a product that is not in this user's wishlist (or someone else's) is a 404 (F13-AC11). */
    public void remove(long userId, String productId) {
        items.delete(owned(userId, productId));
    }

    /**
     * W5 (F13-AC9, F13-AC10): one unit into the cart and out of the wishlist, in one transaction. Archived → 404 and
     * stock 0 → OUT_OF_STOCK come from the catalogue and {@link CartService#add}; they are not caught, so the
     * transaction rolls back and the item stays. Already in the cart → the cart is left as it is.
     */
    public CartDto moveToCart(long userId, String productId) {
        WishlistItem item = owned(userId, productId);
        long id = catalog.requireActiveProduct(item.getProduct().getId()).getId();
        CartDto result = cart.contains(userId, id) ? cart.cart(userId) : cart.add(userId, id);
        items.delete(item);
        items.flush();
        return result;
    }

    private WishlistItem owned(long userId, String productId) {
        return parseId(productId).flatMap(id -> items.findByUserIdAndProductId(userId, id))
                .orElseThrow(() -> ApiException.notFound("Wishlist item"));
    }

    /** Ids are positive numbers; anything else (for example {@code abc}) simply does not exist. */
    static Optional<Long> parseId(String id) {
        if (id == null || id.isEmpty() || id.length() > 18 || !id.chars().allMatch(c -> c >= '0' && c <= '9')) {
            return Optional.empty();
        }
        long value = Long.parseLong(id);
        return value > 0 ? Optional.of(value) : Optional.empty();
    }

    private static ApiException productNotFound() {
        return ApiException.notFound("Product");
    }
}
