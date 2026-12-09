package com.shopflick.auth;

import com.shopflick.common.MaxUtf8Bytes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** A7 body: the same password rules as sign-up (F1-AC2). */
@PasswordsMatch
public record PasswordResetConfirmRequest(
        @NotBlank @Size(max = 100) String token,
        @NotNull @Size(min = 8, max = 72) @MaxUtf8Bytes(72) String password,
        @NotNull String confirmPassword) implements PasswordsMatch.Confirmable {

    @Override
    public String toString() {
        return "PasswordResetConfirmRequest[token=***, password=***]";
    }
}
