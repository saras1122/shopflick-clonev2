package com.shopflick.auth;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.github.benmanes.caffeine.cache.Ticker;
import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;

/**
 * Login lockout (F1-AC10, P-21): the 5th failed sign-in for one email within 15 minutes locks it
 * until 15 minutes after that failure. Attempts while locked do not extend the lock; a success
 * clears the record. The store is bounded (10,000 emails) and entries expire, so it cannot grow
 * without limit. Time comes from the application clock.
 */
@Service
public class LoginAttemptService {

    static final int MAX_FAILURES = 5;
    static final Duration WINDOW = Duration.ofMinutes(15);
    static final long MAX_TRACKED_EMAILS = 10_000;

    /** Failure times inside the window, and the end of the lock once it is set. */
    private record Attempts(List<Instant> failures, Instant lockedUntil) {
    }

    private final Clock clock;
    private final Cache<String, Attempts> attempts;

    public LoginAttemptService(Clock clock) {
        this.clock = clock;
        Ticker ticker = () -> clock.millis() * 1_000_000L;
        this.attempts = Caffeine.newBuilder()
                .maximumSize(MAX_TRACKED_EMAILS)
                .expireAfterWrite(WINDOW)
                .ticker(ticker)
                .build();
    }

    /** Throws 429 with {@code Retry-After} when the email is locked. */
    public void checkAllowed(String email) {
        Attempts current = attempts.getIfPresent(email);
        Instant now = clock.instant();
        if (current != null && current.lockedUntil() != null && now.isBefore(current.lockedUntil())) {
            long seconds = Math.max(1, Duration.between(now, current.lockedUntil()).toSeconds()
                    + (Duration.between(now, current.lockedUntil()).toNanosPart() > 0 ? 1 : 0));
            throw new ApiException(ErrorCode.TOO_MANY_ATTEMPTS,
                    "Too many failed sign-in attempts. Try again in " + Math.ceilDiv(seconds, 60) + " minutes.")
                    .with("retryAfterSeconds", seconds)
                    .withHeader(HttpHeaders.RETRY_AFTER, Long.toString(seconds));
        }
    }

    public void recordFailure(String email) {
        Instant now = clock.instant();
        Instant windowStart = now.minus(WINDOW);
        attempts.asMap().compute(email, (key, current) -> {
            List<Instant> failures = new ArrayList<>();
            if (current != null) {
                current.failures().stream().filter(t -> t.isAfter(windowStart)).forEach(failures::add);
            }
            failures.add(now);
            Instant lockedUntil = failures.size() >= MAX_FAILURES ? now.plus(WINDOW) : null;
            return new Attempts(List.copyOf(failures), lockedUntil);
        });
    }

    public void recordSuccess(String email) {
        attempts.invalidate(email);
    }

    long trackedEmails() {
        attempts.cleanUp();
        return attempts.estimatedSize();
    }
}
