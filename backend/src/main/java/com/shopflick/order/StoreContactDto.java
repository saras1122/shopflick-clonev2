package com.shopflick.order;

import java.util.List;

/** The store contact block on the checkout page (F5-AC3), from configuration. */
public record StoreContactDto(List<String> address, String email, List<String> phones) {

    public StoreContactDto {
        address = List.copyOf(address);
        phones = List.copyOf(phones);
    }
}
