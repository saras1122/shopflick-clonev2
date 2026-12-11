package com.shopflick.cart;

import java.util.List;

/** O6 response (F15-AC1): the updated cart, priced by the server, and what was added or skipped. */
public record BuyAgainResultDto(CartDto cart, List<BuyAgainAddedDto> added, List<BuyAgainSkippedDto> skipped) {

    public BuyAgainResultDto {
        added = List.copyOf(added);
        skipped = List.copyOf(skipped);
    }
}
