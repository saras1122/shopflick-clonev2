package com.shopflick.auth;

import com.shopflick.common.MaxUtf8Bytes;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * A2 body. Name and email are normalised before validation (F1-AC3). There is no {@code role}
 * field, so a role sent by the client is ignored (F1-AC6).
 */
@PasswordsMatch
public record RegisterRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Email @Size(max = 254) String email,
        @NotNull @Size(min = 8, max = 72) @MaxUtf8Bytes(72) String password,
        @NotNull String confirmPassword) implements PasswordsMatch.Confirmable {

    public RegisterRequest {
        name = name == null ? null : name.trim();
        email = Emails.normalise(email);
    }

    @Override
    public String toString() {
        return "RegisterRequest[name=" + name + ", email=" + email + ", password=***]";
    }
}
