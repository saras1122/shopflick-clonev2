package com.shopflick.media;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * T6.07: once a day, deletes images that no product and no order item uses and that are older
 * than 24 hours (an admin may still be filling in the form that uploaded them). The row goes
 * first; the file follows, and a file that cannot be deleted is only logged.
 */
@Component
public class OrphanImageCleanup {

    static final Duration MIN_AGE = Duration.ofHours(24);

    private static final Logger log = LoggerFactory.getLogger(OrphanImageCleanup.class);

    private final ImageService images;
    private final ImageStorage storage;
    private final Clock clock;

    public OrphanImageCleanup(ImageService images, ImageStorage storage, Clock clock) {
        this.images = images;
        this.storage = storage;
        this.clock = clock;
    }

    @Scheduled(cron = "${shopflick.images.cleanup-cron:0 30 3 * * *}", zone = "Asia/Kolkata")
    void scheduled() {
        run();
    }

    /** Runs one cleanup and returns the number of images deleted. */
    public int run() {
        Instant cutoff = clock.instant().minus(MIN_AGE);
        int deleted = 0;
        for (UUID id : images.unusedBefore(cutoff)) {
            Optional<String> key;
            try {
                key = images.deleteIfUnused(id);
            } catch (RuntimeException e) {
                log.warn("Could not delete unused image {}", id, e);
                continue;
            }
            if (key.isPresent()) {
                deleted++;
                try {
                    storage.delete(key.get());
                } catch (RuntimeException e) {
                    log.warn("Deleted image {} but not its file {}", id, key.get(), e);
                }
            }
        }
        if (deleted > 0) {
            log.info("Deleted {} unused images", deleted);
        }
        return deleted;
    }
}
