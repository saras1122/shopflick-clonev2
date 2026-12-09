package com.shopflick.auth;

/** Published inside the request transaction; the mail goes out only after it commits. */
public record PasswordResetRequested(String email, String name, String link) {

    @Override
    public String toString() {
        return "PasswordResetRequested[link=***]";
    }
}
