package com.shopflick.order;

/**
 * Which status changes are allowed (ARCHITECTURE §3.4, Q2). Pure Java. Shoppers may only cancel a
 * PENDING order. Admins move orders forward (skipping steps is allowed) and may cancel PENDING or
 * SHIPPED orders. Nothing leaves DELIVERED or CANCELLED, and nothing moves backward.
 */
public final class OrderStatusPolicy {

    private OrderStatusPolicy() {
    }

    public static boolean canTransition(OrderStatus from, OrderStatus to, Actor actor) {
        if (from == to || from.isFinal()) {
            return false;
        }
        return switch (actor) {
            case SHOPPER -> from == OrderStatus.PENDING && to == OrderStatus.CANCELLED;
            case ADMIN -> to == OrderStatus.CANCELLED
                    ? from == OrderStatus.PENDING || from == OrderStatus.SHIPPED
                    : to.ordinal() > from.ordinal();
            case SYSTEM -> false;
        };
    }

    /** Whether the shopper sees "Cancel order" (F6-AC6). */
    public static boolean shopperCanCancel(OrderStatus status) {
        return canTransition(status, OrderStatus.CANCELLED, Actor.SHOPPER);
    }
}
