package com.shopflick.common;

import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Maps a database constraint name to the error code a client understands, for the rare race
 * where two requests pass the service check at once and the unique key stops the second.
 * Constraint names come from DATABASE_DESIGN.md.
 */
public final class ConstraintErrorCodes {

    private static final Map<String, ErrorCode> CODES = Map.of(
            "UK_USERS_EMAIL", ErrorCode.EMAIL_TAKEN,
            "UK_CART_ITEMS_USER_PRODUCT", ErrorCode.CART_ITEM_EXISTS);

    private ConstraintErrorCodes() {
    }

    /** Finds a known constraint name in the database's message (H2 reports names in upper case). */
    public static Optional<ErrorCode> resolve(String databaseMessage) {
        if (databaseMessage == null) {
            return Optional.empty();
        }
        String upper = databaseMessage.toUpperCase(Locale.ROOT);
        return CODES.entrySet().stream()
                .filter(e -> upper.contains(e.getKey()))
                .map(Map.Entry::getValue)
                .findFirst();
    }
}
