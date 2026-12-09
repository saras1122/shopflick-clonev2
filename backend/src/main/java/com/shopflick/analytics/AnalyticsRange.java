package com.shopflick.analytics;

import com.shopflick.common.ApiException;
import java.util.Arrays;

/** The four periods of every analytics view (F10-AC2): 7 or 30 days, 12 months, 5 years. */
public enum AnalyticsRange {
    LAST_7_DAYS("7d", Granularity.DAY, 7),
    LAST_30_DAYS("30d", Granularity.DAY, 30),
    LAST_12_MONTHS("12m", Granularity.MONTH, 12),
    LAST_5_YEARS("5y", Granularity.YEAR, 5);

    /** How long one bucket is. */
    public enum Granularity { DAY, MONTH, YEAR }

    private final String param;
    private final Granularity granularity;
    private final int buckets;

    AnalyticsRange(String param, Granularity granularity, int buckets) {
        this.param = param;
        this.granularity = granularity;
        this.buckets = buckets;
    }

    public String param() {
        return param;
    }

    public Granularity granularity() {
        return granularity;
    }

    public int buckets() {
        return buckets;
    }

    public static AnalyticsRange parse(String value) {
        return Arrays.stream(values()).filter(r -> r.param.equals(value)).findFirst()
                .orElseThrow(() -> ApiException.invalid("range", "must be one of 7d, 30d, 12m, 5y"));
    }
}
