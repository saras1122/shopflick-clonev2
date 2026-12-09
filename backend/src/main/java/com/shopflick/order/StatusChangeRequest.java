package com.shopflick.order;

import jakarta.validation.constraints.NotNull;

/** R3 body: the new status and the version the admin saw. */
public record StatusChangeRequest(@NotNull OrderStatus status, @NotNull Long version) {
}
