package com.shopflick.order;

import java.math.BigDecimal;

/** An order line as bought (API_SPEC §1.3). {@code category} is the category slug at purchase. */
public record OrderItemDto(long productId, String name, String category, String imageUrl, BigDecimal unitPrice,
        int quantity, BigDecimal lineTotal) {
}
