package com.shopflick.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** One order in full (O2, O4, O5; F6-AC7). {@code cancellable} says whether the shopper may cancel it. */
public record OrderDetailDto(long id, String number, OrderStatus status, Instant createdAt, int itemCount,
        BigDecimal total, List<OrderItemDto> previewItems, List<OrderItemDto> items, ShippingDto shipping,
        BigDecimal subtotal, BigDecimal fee, String feeLabel, LocalDate estimatedDelivery,
        List<StatusChangeDto> history, boolean cancellable) {

    public OrderDetailDto {
        previewItems = List.copyOf(previewItems);
        items = List.copyOf(items);
        history = List.copyOf(history);
    }
}
