package com.shopflick.order;

/** Order lifecycle (ARCHITECTURE §3.4), in forward order. DELIVERED and CANCELLED are final. */
public enum OrderStatus {
    PENDING,
    SHIPPED,
    IN_TRANSIT,
    DELIVERED,
    CANCELLED;

    public boolean isFinal() {
        return this == DELIVERED || this == CANCELLED;
    }
}
