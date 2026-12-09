package com.shopflick.auth;

import java.time.Clock;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** T8.03: deletes reset tokens created more than 7 days ago, daily. */
@Component
public class PasswordResetPurge {

    static final Duration KEEP = Duration.ofDays(7);
    private static final Logger log = LoggerFactory.getLogger(PasswordResetPurge.class);

    private final PasswordResetTokenRepository tokens;
    private final Clock clock;

    public PasswordResetPurge(PasswordResetTokenRepository tokens, Clock clock) {
        this.tokens = tokens;
        this.clock = clock;
    }

    @Scheduled(cron = "${shopflick.password-reset.purge-cron:0 45 3 * * *}", zone = "Asia/Kolkata")
    void scheduled() {
        run();
    }

    public int run() {
        int deleted = tokens.deleteCreatedBefore(clock.instant().minus(KEEP));
        if (deleted > 0) {
            log.info("Deleted {} password reset tokens older than {} days", deleted, KEEP.toDays());
        }
        return deleted;
    }
}
