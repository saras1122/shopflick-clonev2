package com.shopflick.catalog;

import java.util.Locale;

/**
 * Makes user text safe inside a SQL {@code LIKE} pattern with {@code ESCAPE '\'}: {@code %},
 * {@code _} and {@code \} match themselves (F2-AC8). v1 put the text into a regex and crashed on
 * {@code (}.
 */
public final class LikeEscaper {

    public static final char ESCAPE = '\\';

    private LikeEscaper() {
    }

    public static String escape(String text) {
        StringBuilder out = new StringBuilder(text.length() + 8);
        for (char c : text.toCharArray()) {
            if (c == '\\' || c == '%' || c == '_') {
                out.append(ESCAPE);
            }
            out.append(c);
        }
        return out.toString();
    }

    /** A case-insensitive "contains" pattern for {@code LOWER(column) LIKE pattern ESCAPE '\'}. */
    public static String contains(String text) {
        return "%" + escape(text.toLowerCase(Locale.ROOT)) + "%";
    }
}
