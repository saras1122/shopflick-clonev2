package com.shopflick.cart;

/** Why an order line was not put back in the cart by "Buy again" (F15-AC3). */
public enum BuyAgainSkipReason {
    /** The product is archived or no longer exists. */
    UNAVAILABLE,
    /** The product has no stock left. */
    OUT_OF_STOCK,
    /** The product is already in the cart; its quantity is left as it is. */
    ALREADY_IN_CART
}
