package com.shopflick.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** A6 body. The email is normalised as at sign-up, so the lookup matches. */
public record PasswordResetRequest(@NotBlank @Email @Size(max = 254) String email) {

    public PasswordResetRequest {
        email = Emails.normalise(email);
    }
}
