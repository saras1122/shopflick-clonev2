package com.shopflick.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.ZoneId;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * Typed application settings ({@code shopflick.*}). Validated at start-up, so a bad
 * configuration stops the application instead of failing later (DEVELOPER_GUIDE §3).
 * Later phases add their own groups (orders, mail).
 */
@Validated
@ConfigurationProperties(prefix = "shopflick")
public record AppProperties(
        @Valid @NotNull Auth auth,
        @Valid @NotNull @DefaultValue Admin admin,
        @Valid @NotNull @DefaultValue Images images,
        @NotNull @DefaultValue Seed seed,
        @NotNull @DefaultValue("Asia/Kolkata") ZoneId businessZone,
        @NotBlank @DefaultValue("http://localhost:3000") String appBaseUrl) {

    /** Minimum HS256 key length: 256 bits. */
    public static final int MIN_JWT_SECRET_BYTES = 32;

    public record Auth(
            String jwtSecret,
            @DefaultValue("true") boolean cookieSecure,
            @NotNull @DefaultValue("8h") Duration sessionTtl) {

        @AssertTrue(message = "SHOPFLICK_JWT_SECRET must be at least 32 bytes")
        public boolean isJwtSecretStrong() {
            return jwtSecret != null && jwtSecret.getBytes(StandardCharsets.UTF_8).length >= MIN_JWT_SECRET_BYTES;
        }

        @Override
        public String toString() {
            return "Auth[jwtSecret=***, cookieSecure=" + cookieSecure + ", sessionTtl=" + sessionTtl + "]";
        }
    }

    /** First admin, created at start-up when both values are set (F1-AC13). */
    public record Admin(String email, String password) {

        public boolean isConfigured() {
            return email != null && !email.isBlank() && password != null && !password.isBlank();
        }

        @Override
        public String toString() {
            return "Admin[email=" + email + ", password=***]";
        }
    }

    /** Where image files are stored (ADR-0005). In Docker this is on the data volume. */
    public record Images(@NotBlank @DefaultValue("./data/images") String dir) {
    }

    /** Demo data loaded at start-up: the demo catalogue (F2-AC17). */
    public record Seed(@DefaultValue("false") boolean demo) {
    }
}
