package com.shopflick.analytics;

import com.shopflick.analytics.AnalyticsDtos.CategoriesDto;
import com.shopflick.analytics.AnalyticsDtos.CategorySlice;
import com.shopflick.analytics.AnalyticsDtos.CitiesDto;
import com.shopflick.analytics.AnalyticsDtos.CitySlice;
import com.shopflick.analytics.AnalyticsDtos.RevenueBucket;
import com.shopflick.analytics.AnalyticsDtos.RevenueDto;
import com.shopflick.analytics.AnalyticsDtos.SalesBucket;
import com.shopflick.analytics.AnalyticsDtos.SalesDto;
import com.shopflick.analytics.AnalyticsRepository.DayTotals;
import com.shopflick.config.AppProperties;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** N1–N4: sales, cities, categories and revenue (F10). Cancelled orders never count. */
@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    /** Cities shown before the rest becomes "Other" (F10-AC4). */
    public static final int TOP_CITIES = 10;

    private static final BigDecimal NO_REVENUE = new BigDecimal("0.00");

    private final AnalyticsRepository repository;
    private final Clock clock;
    private final ZoneId zone;

    public AnalyticsService(AnalyticsRepository repository, Clock clock, AppProperties app) {
        this.repository = repository;
        this.clock = clock;
        this.zone = app.businessZone();
    }

    /** N1 (F10-AC3): orders and units per bucket. */
    public SalesDto sales(String rangeParam) {
        AnalyticsRange range = AnalyticsRange.parse(rangeParam);
        LocalDate today = today();
        Map<LocalDate, long[]> perDay = days(range, today).stream()
                .collect(Collectors.toMap(DayTotals::day, d -> new long[] {d.orders(), d.units()}));
        return new SalesDto(range.param(), BucketFiller.fill(range, today, perDay, new long[] {0, 0},
                (a, b) -> new long[] {a[0] + b[0], a[1] + b[1]}, (label, t) -> new SalesBucket(label, t[0], t[1])));
    }

    /** N4 (F10-AC6): the sum of order subtotals per bucket; the fee is not revenue. */
    public RevenueDto revenue(String rangeParam) {
        AnalyticsRange range = AnalyticsRange.parse(rangeParam);
        LocalDate today = today();
        Map<LocalDate, BigDecimal> perDay = days(range, today).stream()
                .collect(Collectors.toMap(DayTotals::day, DayTotals::revenue));
        return new RevenueDto(range.param(),
                BucketFiller.fill(range, today, perDay, NO_REVENUE, BigDecimal::add, RevenueBucket::new));
    }

    /** N2 (F10-AC4): orders per city, the top 10 and "Other". */
    public CitiesDto cities(String rangeParam) {
        AnalyticsRange range = AnalyticsRange.parse(rangeParam);
        LocalDate today = today();
        List<CitySlice> all = repository.ordersPerCity(start(range, today), end(today)).stream()
                .map(row -> new CitySlice(row.label(), row.count())).toList();
        return new CitiesDto(range.param(), BucketFiller.topWithOther(all, TOP_CITIES, CitySlice::orders,
                rest -> new CitySlice(BucketFiller.OTHER, rest)));
    }

    /** N3 (F10-AC5): units sold per category, from what the orders recorded at the time. */
    public CategoriesDto categories(String rangeParam) {
        AnalyticsRange range = AnalyticsRange.parse(rangeParam);
        LocalDate today = today();
        return new CategoriesDto(range.param(), repository.unitsPerCategory(start(range, today), end(today)).stream()
                .map(row -> new CategorySlice(row.label(), row.count())).toList());
    }

    private List<DayTotals> days(AnalyticsRange range, LocalDate today) {
        return repository.dailyTotals(start(range, today), end(today), zone);
    }

    private LocalDate today() {
        return LocalDate.ofInstant(clock.instant(), zone);
    }

    private Instant start(AnalyticsRange range, LocalDate today) {
        return BucketFiller.firstDay(range, today).atStartOfDay(zone).toInstant();
    }

    private Instant end(LocalDate today) {
        return today.plusDays(1).atStartOfDay(zone).toInstant();
    }
}
