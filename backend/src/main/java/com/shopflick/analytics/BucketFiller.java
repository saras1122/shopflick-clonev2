package com.shopflick.analytics;

import com.shopflick.analytics.AnalyticsRange.Granularity;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.BinaryOperator;
import java.util.function.Function;

/**
 * Pure rules for analytics buckets (F10-AC2, F10-AC4): which buckets a range has, their labels,
 * folding daily totals into them with zeros for empty buckets, and "top N plus Other".
 */
public final class BucketFiller {

    public static final String OTHER = "Other";

    private BucketFiller() {
    }

    /** The first day of the range: the oldest bucket's start, with today in the last bucket. */
    public static LocalDate firstDay(AnalyticsRange range, LocalDate today) {
        int back = range.buckets() - 1;
        return switch (range.granularity()) {
            case DAY -> today.minusDays(back);
            case MONTH -> today.withDayOfMonth(1).minusMonths(back);
            case YEAR -> today.withDayOfYear(1).minusYears(back);
        };
    }

    /** The bucket label of a day: {@code 2026-12-09}, {@code 2026-12} or {@code 2026}. */
    public static String label(LocalDate day, Granularity granularity) {
        return switch (granularity) {
            case DAY -> day.toString();
            case MONTH -> YearMonth.from(day).toString();
            case YEAR -> String.valueOf(day.getYear());
        };
    }

    /** Every bucket label of the range, oldest first. */
    public static List<String> labels(AnalyticsRange range, LocalDate today) {
        LocalDate day = firstDay(range, today);
        List<String> labels = new ArrayList<>(range.buckets());
        for (int i = 0; i < range.buckets(); i++) {
            labels.add(label(day, range.granularity()));
            day = switch (range.granularity()) {
                case DAY -> day.plusDays(1);
                case MONTH -> day.plusMonths(1);
                case YEAR -> day.plusYears(1);
            };
        }
        return labels;
    }

    /**
     * Folds per-day values into the range's buckets. Days outside the range are ignored; empty
     * buckets get {@code zero}.
     */
    public static <V, B> List<B> fill(AnalyticsRange range, LocalDate today, Map<LocalDate, V> perDay, V zero,
            BinaryOperator<V> add, BucketMaker<V, B> make) {
        List<String> labels = labels(range, today);
        Map<String, V> totals = new java.util.LinkedHashMap<>();
        labels.forEach(label -> totals.put(label, zero));
        perDay.forEach((day, value) -> totals.computeIfPresent(label(day, range.granularity()),
                (label, sum) -> add.apply(sum, value)));
        return labels.stream().map(label -> make.make(label, totals.get(label))).toList();
    }

    /** Builds one bucket from its label and total. */
    @FunctionalInterface
    public interface BucketMaker<V, B> {
        B make(String label, V total);
    }

    /**
     * The first {@code n} slices as they are (already sorted, largest first) and the rest added up
     * as one "Other" slice, if there is any rest.
     */
    public static <S> List<S> topWithOther(List<S> sorted, int n, Function<S, Long> value,
            Function<Long, S> other) {
        if (sorted.size() <= n) {
            return List.copyOf(sorted);
        }
        List<S> result = new ArrayList<>(sorted.subList(0, n));
        long rest = sorted.subList(n, sorted.size()).stream().mapToLong(value::apply).sum();
        result.add(other.apply(rest));
        return result;
    }
}
