package com.shopflick.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** An order card (F6-AC3): the first two items, the item count and the total. */
public record OrderSummaryDto(long id, String number, OrderStatus status, Instant createdAt, int itemCount,
        BigDecimal total, List<OrderItemDto> previewItems) {

    public OrderSummaryDto {
        previewItems = List.copyOf(previewItems);
    }
}
