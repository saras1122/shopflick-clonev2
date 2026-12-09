package com.shopflick.auth;

import java.util.Optional;

/** Who may change whose role (F7-AC5). Plain Java so the rules are unit-tested without Spring. */
public final class RoleChangePolicy {

    /** Why a change is refused. */
    public enum Refusal {
        /** An admin cannot change their own role, so nobody locks themselves out by accident. */
        SELF_ROLE_CHANGE,
        /** The shop always keeps at least one admin. */
        LAST_ADMIN
    }

    private RoleChangePolicy() {
    }

    /**
     * @param adminCount the number of admins now, including the target if it is one
     * @return the reason the change is refused, or empty when it may go ahead
     */
    public static Optional<Refusal> check(long actorId, long targetId, Role current, Role requested, long adminCount) {
        if (actorId == targetId) {
            return Optional.of(Refusal.SELF_ROLE_CHANGE);
        }
        if (current == Role.ADMIN && requested != Role.ADMIN && adminCount <= 1) {
            return Optional.of(Refusal.LAST_ADMIN);
        }
        return Optional.empty();
    }
}
