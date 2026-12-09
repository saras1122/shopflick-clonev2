package com.shopflick.order;

import com.shopflick.common.ApiException;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.Locale;
import java.util.Set;

/** The history tabs (O3, F6-AC1, F6-AC2): {@code open} is On Shipping. */
public enum OrderTab {
    OPEN(EnumSet.of(OrderStatus.PENDING, OrderStatus.SHIPPED, OrderStatus.IN_TRANSIT)),
    DELIVERED(EnumSet.of(OrderStatus.DELIVERED)),
    CANCELLED(EnumSet.of(OrderStatus.CANCELLED));

    private final Set<OrderStatus> statuses;

    OrderTab(Set<OrderStatus> statuses) {
        this.statuses = statuses;
    }

    public Set<OrderStatus> statuses() {
        return statuses;
    }

    /** {@code open}, {@code delivered} or {@code cancelled}; anything else is a 400 on {@code tab}. */
    public static OrderTab parse(String value) {
        return Arrays.stream(values())
                .filter(t -> t.name().equals(value.toUpperCase(Locale.ROOT)))
                .findFirst()
                .orElseThrow(() -> ApiException.invalid("tab", "must be open, delivered or cancelled"));
    }
}
