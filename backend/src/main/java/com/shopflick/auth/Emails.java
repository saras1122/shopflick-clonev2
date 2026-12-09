package com.shopflick.auth;

import java.util.Locale;

/** Email normalisation used before every save and lookup (F1-AC3). */
public final class Emails {

    private Emails() {
    }

    public static String normalise(String email) {
        return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
    }
}
