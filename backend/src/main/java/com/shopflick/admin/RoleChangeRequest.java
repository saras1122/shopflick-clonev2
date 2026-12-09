package com.shopflick.admin;

import com.shopflick.auth.Role;
import jakarta.validation.constraints.NotNull;

/** U2 body: the new role, GENERAL or ADMIN. Any other value is a 400. */
public record RoleChangeRequest(@NotNull Role role) {
}
