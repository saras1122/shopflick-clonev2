package com.shopflick.order;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/** Order numbers {@code SF-<year>-<6-digit sequence>} (F5-AC12). The year is the business-zone date's. */
public final class OrderNumberGenerator {

    private OrderNumberGenerator() {
    }

    public static String format(Instant now, ZoneId zone, long sequence) {
        return String.format("SF-%d-%06d", LocalDate.ofInstant(now, zone).getYear(), sequence);
    }
}
