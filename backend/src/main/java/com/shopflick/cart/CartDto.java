package com.shopflick.cart;

import java.math.BigDecimal;
import java.util.List;

/** K1–K3 response: the whole cart with server-computed totals (API_SPEC §1.3). */
public record CartDto(List<CartLineDto> items, int totalQuantity, BigDecimal subtotal) {

    public CartDto {
        items = List.copyOf(items);
    }
}
