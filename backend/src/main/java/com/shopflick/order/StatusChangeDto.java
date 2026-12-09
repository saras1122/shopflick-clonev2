package com.shopflick.order;

import java.time.Instant;

/** One row of an order's status timeline. {@code from} is null for the first one. */
public record StatusChangeDto(OrderStatus from, OrderStatus to, Instant at, Actor by) {
}
