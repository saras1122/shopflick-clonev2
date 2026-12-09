package com.shopflick.analytics;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** TC-ANL-13: buckets, labels, gap filling and "top N + Other". */
class BucketFillerTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 1);

    @Test
    void labelsEndTodayAndCrossMonthsAndYears() {
        assertThat(BucketFiller.labels(AnalyticsRange.LAST_7_DAYS, TODAY))
                .containsExactly("2026-02-23", "2026-02-24", "2026-02-25", "2026-02-26", "2026-02-27", "2026-02-28",
                        "2026-03-01");
        assertThat(BucketFiller.labels(AnalyticsRange.LAST_12_MONTHS, TODAY)).startsWith("2025-04").endsWith("2026-03");
        assertThat(BucketFiller.labels(AnalyticsRange.LAST_5_YEARS, TODAY))
                .containsExactly("2022", "2023", "2024", "2025", "2026");
        assertThat(BucketFiller.labels(AnalyticsRange.LAST_30_DAYS, TODAY)).hasSize(30).startsWith("2026-01-31");
    }

    @Test
    void fillsGapsAndFoldsDaysIntoTheirBucket() {
        Map<LocalDate, Long> perDay = Map.of(
                LocalDate.of(2026, 3, 1), 2L,
                LocalDate.of(2026, 2, 3), 1L,
                LocalDate.of(2026, 2, 27), 4L,
                LocalDate.of(2024, 1, 1), 9L); // outside 12 months: ignored
        List<String> monthly = BucketFiller.fill(AnalyticsRange.LAST_12_MONTHS, TODAY, perDay, 0L, Long::sum,
                (label, total) -> label + "=" + total);
        assertThat(monthly).hasSize(12).endsWith("2026-02=5", "2026-03=2").contains("2025-04=0");
    }

    @Test
    void keepsTheTopAndAddsUpTheRest() {
        List<Long> sorted = List.of(9L, 7L, 5L, 3L, 1L);
        assertThat(BucketFiller.topWithOther(sorted, 3, v -> v, rest -> -rest)).containsExactly(9L, 7L, 5L, -4L);
        assertThat(BucketFiller.topWithOther(sorted, 5, v -> v, rest -> -rest)).isEqualTo(sorted);
    }

    @Test
    void parsesOnlyTheFourRanges() {
        assertThat(AnalyticsRange.parse("30d")).isEqualTo(AnalyticsRange.LAST_30_DAYS);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> AnalyticsRange.parse("7D"))
                .isInstanceOf(com.shopflick.common.ApiException.class);
    }
}
