package com.shopflick.auth;

import com.shopflick.config.AppProperties;
import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * The session cookie (F1-AC8, F1-AC12). Setting and clearing use identical attributes, so the
 * browser really removes it (v1 cleared it with different flags).
 */
@Component
public class SessionCookies {

    public static final String NAME = "SHOPFLICK_SESSION";

    private final AppProperties properties;

    public SessionCookies(AppProperties properties) {
        this.properties = properties;
    }

    public ResponseCookie session(String token) {
        return base(token).maxAge(properties.auth().sessionTtl()).build();
    }

    public ResponseCookie cleared() {
        return base("").maxAge(Duration.ZERO).build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(properties.auth().cookieSecure())
                .sameSite("Lax")
                .path("/");
    }
}
