package com.shopflick.auth;

/** The signed-in user of the current request, as controllers see it (no entity, no hash). */
public record SessionUser(long id, String email, Role role) {

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
