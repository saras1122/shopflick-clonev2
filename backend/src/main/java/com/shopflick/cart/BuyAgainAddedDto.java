package com.shopflick.cart;

/** A line "Buy again" put in the cart; {@code quantity < requested} when stock (or the 99 cap) was lower. */
public record BuyAgainAddedDto(long productId, String name, int requested, int quantity) {
}
