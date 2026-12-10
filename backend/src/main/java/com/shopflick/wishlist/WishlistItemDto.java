package com.shopflick.wishlist;

import com.shopflick.catalog.ProductSummaryDto;
import java.time.Instant;

/** One saved product (W1). {@code available} is false once the product is archived; prices are live. */
public record WishlistItemDto(ProductSummaryDto product, Instant savedAt, boolean available) {
}
