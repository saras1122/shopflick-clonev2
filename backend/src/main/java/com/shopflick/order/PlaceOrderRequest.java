package com.shopflick.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/**
 * O2. Only the shipping details: the user comes from the session, and items and prices from the
 * server's cart (F5-AC8). Any other field in the body is ignored.
 */
public record PlaceOrderRequest(@Valid @NotNull ShippingRequest shipping) {
}
