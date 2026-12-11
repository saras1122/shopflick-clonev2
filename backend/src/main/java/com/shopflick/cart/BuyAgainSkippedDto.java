package com.shopflick.cart;

/** A line "Buy again" did not add, and why. {@code name} is the name stored on the order line. */
public record BuyAgainSkippedDto(long productId, String name, int requested, BuyAgainSkipReason reason) {
}
