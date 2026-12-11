package com.shopflick.cart;

/** One line of a past order to put back in the cart: the product, its name on the order and the quantity ordered. */
public record BuyAgainLine(long productId, String name, int requested) {
}
