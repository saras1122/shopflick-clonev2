package com.shopflick.order;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** One row of the admin order list (R1, F9-AC1): the order card plus customer, city and pincode. */
public record AdminOrderSummaryDto(long id, String number, OrderStatus status, Instant createdAt, int itemCount,
        BigDecimal total, List<OrderItemDto> previewItems, CustomerDto customer, String city, String pincode) {

    public AdminOrderSummaryDto {
        previewItems = List.copyOf(previewItems);
    }
}
