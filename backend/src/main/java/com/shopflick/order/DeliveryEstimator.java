package com.shopflick.order;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** "Delivered by" (F5-AC2): today in the business time zone plus the configured days. Pure Java. */
public final class DeliveryEstimator {

    private DeliveryEstimator() {
    }

    public static LocalDate estimate(Instant now, ZoneId zone, int days) {
        return LocalDate.ofInstant(now, zone).plusDays(days);
    }
}
