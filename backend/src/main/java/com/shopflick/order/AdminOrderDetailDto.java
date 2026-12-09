package com.shopflick.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * One order as admins see it (R2, R3; F9-AC3): the shopper's detail plus the customer, the
 * {@code version} to send back on R3, and the statuses an admin may move it to now.
 */
public record AdminOrderDetailDto(long id, String number, OrderStatus status, Instant createdAt, int itemCount,
        BigDecimal total, List<OrderItemDto> items, ShippingDto shipping, BigDecimal subtotal, BigDecimal fee,
        String feeLabel, LocalDate estimatedDelivery, List<StatusChangeDto> history, CustomerDto customer,
        long version, List<OrderStatus> allowedStatuses) {

    public AdminOrderDetailDto {
        items = List.copyOf(items);
        history = List.copyOf(history);
        allowedStatuses = List.copyOf(allowedStatuses);
    }
}
