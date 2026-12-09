package com.shopflick.auth;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Password reset by emailed link (F11). Request always ends the same way for the caller (F11-AC1); only
 * a known, not rate-limited email gets a new token and a mail.
 */
@Service
public class PasswordResetService {

    static final Duration TOKEN_TTL = Duration.ofMinutes(30);
    static final Duration RATE_WINDOW = Duration.ofHours(1);
    static final int MAX_PER_WINDOW = 3;
    static final int TOKEN_BYTES = 32;

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Base64.Encoder URL_SAFE = Base64.getUrlEncoder().withoutPadding();

    private final UserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final PasswordEncoder encoder;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final String appBaseUrl;

    public PasswordResetService(UserRepository users, PasswordResetTokenRepository tokens, PasswordEncoder encoder,
            ApplicationEventPublisher events, Clock clock, AppProperties properties) {
        this.users = users;
        this.tokens = tokens;
        this.encoder = encoder;
        this.events = events;
        this.clock = clock;
        this.appBaseUrl = properties.appBaseUrl().replaceAll("/+$", "");
    }

    /** A6. Returns whether a mail was queued, for tests; the controller answers the same either way. */
    @Transactional
    public boolean request(String email) {
        Optional<User> found = users.lockByEmail(email);
        if (found.isEmpty()) {
            return false;
        }
        User user = found.get();
        Instant now = clock.instant();
        if (tokens.countCreatedSince(user.getId(), now.minus(RATE_WINDOW)) >= MAX_PER_WINDOW) {
            return false; // F11-AC7: still 202, but nothing is sent.
        }
        tokens.invalidateUnused(user.getId(), now);
        String token = newToken();
        tokens.insert(user.getId(), sha256Hex(token), now.plus(TOKEN_TTL), now);
        events.publishEvent(new PasswordResetRequested(user.getEmail(), user.getName(),
                appBaseUrl + "/reset-password?token=" + token));
        return true;
    }

    /** A7: one use, within 30 minutes; older sessions stop working (F11-AC3, F11-AC4, F11-AC6). */
    @Transactional
    public void confirm(String token, String newPassword) {
        Instant now = clock.instant();
        PasswordResetTokenRepository.Usable usable = tokens.findUsable(sha256Hex(token), now)
                .filter(found -> tokens.markUsed(found.id(), now))
                .orElseThrow(PasswordResetService::invalidToken);
        User user = users.findById(usable.userId()).orElseThrow(PasswordResetService::invalidToken);
        user.changePassword(encoder.encode(newPassword), now);
    }

    static String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        return URL_SAFE.encodeToString(bytes);
    }

    static String sha256Hex(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required by every Java platform", e);
        }
    }

    private static ApiException invalidToken() {
        return new ApiException(ErrorCode.INVALID_RESET_TOKEN,
                "This reset link is invalid or has expired. Request a new one.");
    }
}
