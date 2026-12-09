package com.shopflick.order;

import com.shopflick.cart.CartLineDto;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** O1: what the shopper is about to buy, priced by the server (F5-AC1…3). */
public record CheckoutPreviewDto(List<CartLineDto> items, int itemCount, BigDecimal subtotal, BigDecimal fee,
        String feeLabel, BigDecimal total, LocalDate estimatedDelivery, StoreContactDto storeContact) {

    public CheckoutPreviewDto {
        items = List.copyOf(items);
    }
}
