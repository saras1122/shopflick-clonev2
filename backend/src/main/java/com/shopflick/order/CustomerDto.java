package com.shopflick.order;

/** Who placed an order, as admins see it (R1, R2). Null fields if the account no longer exists. */
public record CustomerDto(long id, String name, String email) {
}
