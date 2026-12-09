package com.shopflick.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.support.MutableClock;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

/** TC-AUTH-16 and the window rules of F1-AC10. */
class LoginAttemptServiceTest {

    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-09T10:00:00Z"));
    private final LoginAttemptService service = new LoginAttemptService(clock);

    @Test
    void storeStaysWithinItsMaximumSize() {
        for (int i = 0; i < LoginAttemptService.MAX_TRACKED_EMAILS + 500; i++) {
            service.recordFailure("user" + i + "@example.com");
        }
        assertThat(service.trackedEmails()).isLessThanOrEqualTo(LoginAttemptService.MAX_TRACKED_EMAILS);
    }

    @Test
    void entriesExpireAfterTheWindow() {
        service.recordFailure("a@example.com");
        assertThat(service.trackedEmails()).isEqualTo(1);
        clock.advance(Duration.ofMinutes(15).plusSeconds(1));
        assertThat(service.trackedEmails()).isZero();
    }

    @Test
    void failuresOutsideTheWindowDoNotCount() {
        for (int i = 0; i < 4; i++) {
            service.recordFailure("a@example.com");
        }
        clock.advance(Duration.ofMinutes(10));
        service.recordFailure("a@example.com"); // 5 within 15 minutes → locked
        assertThatThrownBy(() -> service.checkAllowed("a@example.com")).isInstanceOf(ApiException.class);

        MutableClock other = new MutableClock(Instant.parse("2026-12-09T10:00:00Z"));
        LoginAttemptService fresh = new LoginAttemptService(other);
        for (int i = 0; i < 4; i++) {
            fresh.recordFailure("b@example.com");
        }
        other.advance(Duration.ofMinutes(16));
        fresh.recordFailure("b@example.com"); // the first four are outside the window
        assertThatCode(() -> fresh.checkAllowed("b@example.com")).doesNotThrowAnyException();
    }

    @Test
    void lockReportsRetryAfterInSecondsAndMinutes() {
        for (int i = 0; i < 5; i++) {
            service.recordFailure("a@example.com");
        }
        clock.advance(Duration.ofSeconds(30).plusMillis(500));
        assertThatThrownBy(() -> service.checkAllowed("a@example.com"))
                .isInstanceOfSatisfying(ApiException.class, ex -> {
                    assertThat(ex.code()).isEqualTo(ErrorCode.TOO_MANY_ATTEMPTS);
                    assertThat(ex.headers()).containsEntry("Retry-After", "870");
                    assertThat(ex.getMessage()).contains("15 minutes");
                });
    }

    @Test
    void successClearsTheRecord() {
        for (int i = 0; i < 5; i++) {
            service.recordFailure("a@example.com");
        }
        service.recordSuccess("a@example.com");
        assertThatCode(() -> service.checkAllowed("a@example.com")).doesNotThrowAnyException();
    }
}
