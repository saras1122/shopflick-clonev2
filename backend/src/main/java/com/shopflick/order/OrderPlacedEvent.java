package com.shopflick.order;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Published inside the checkout transaction; handled only after it commits (F5-AC13). */
public record OrderPlacedEvent(long orderId, String number, String email, String fullName, BigDecimal total,
        LocalDate estimatedDelivery) {
}
