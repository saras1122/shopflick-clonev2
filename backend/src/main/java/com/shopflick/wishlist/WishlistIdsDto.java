package com.shopflick.wishlist;

import java.util.List;

/** W2: the ids of every saved product (at most {@link WishlistService#MAX_ITEMS}), for the hearts on cards. */
public record WishlistIdsDto(List<Long> productIds) {

    public WishlistIdsDto {
        productIds = List.copyOf(productIds);
    }
}
