package com.shopflick.analytics;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * The analytics queries (F10-AC8): each one is a single {@code GROUP BY} in SQL over
 * non-cancelled orders created in {@code [from, to)}. Days are counted in the business time zone.
 */
@Repository
public class AnalyticsRepository {

    /** Orders, units and revenue of one day in the business time zone. */
    public record DayTotals(LocalDate day, long orders, long units, BigDecimal revenue) {
    }

    public record LabelCount(String label, long count) {
    }

    private final JdbcTemplate jdbc;

    public AnalyticsRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<DayTotals> dailyTotals(Instant from, Instant to, ZoneId zone) {
        return jdbc.query("""
                SELECT y, m, d, COUNT(*) AS orders, SUM(item_count) AS units, SUM(subtotal) AS revenue
                  FROM (SELECT EXTRACT(YEAR FROM l) AS y, EXTRACT(MONTH FROM l) AS m, EXTRACT(DAY FROM l) AS d,
                               item_count, subtotal
                          FROM (SELECT created_at AT TIME ZONE ? AS l, item_count, subtotal
                                  FROM orders
                                 WHERE status <> 'CANCELLED' AND created_at >= ? AND created_at < ?) AS local_orders
                       ) AS days
                 GROUP BY y, m, d""",
                (rs, i) -> new DayTotals(LocalDate.of(rs.getInt("y"), rs.getInt("m"), rs.getInt("d")),
                        rs.getLong("orders"), rs.getLong("units"), rs.getBigDecimal("revenue")),
                zone.getId(), Timestamp.from(from), Timestamp.from(to));
    }

    /** Orders per city, cities compared trimmed and ignoring case; largest first. */
    public List<LabelCount> ordersPerCity(Instant from, Instant to) {
        return jdbc.query("""
                SELECT MIN(TRIM(ship_city)) AS label, COUNT(*) AS n
                  FROM orders
                 WHERE status <> 'CANCELLED' AND created_at >= ? AND created_at < ?
                 GROUP BY LOWER(TRIM(ship_city))
                 ORDER BY n DESC, label""",
                (rs, i) -> new LabelCount(rs.getString("label"), rs.getLong("n")), Timestamp.from(from),
                Timestamp.from(to));
    }

    /** Units sold per category, from the order item snapshots; largest first. */
    public List<LabelCount> unitsPerCategory(Instant from, Instant to) {
        return jdbc.query("""
                SELECT COALESCE(c.label, oi.category_slug) AS label, SUM(oi.quantity) AS n
                  FROM order_items oi
                  JOIN orders o ON o.id = oi.order_id
                  LEFT JOIN categories c ON c.slug = oi.category_slug
                 WHERE o.status <> 'CANCELLED' AND o.created_at >= ? AND o.created_at < ?
                 GROUP BY COALESCE(c.label, oi.category_slug)
                 ORDER BY n DESC, label""",
                (rs, i) -> new LabelCount(rs.getString("label"), rs.getLong("n")), Timestamp.from(from),
                Timestamp.from(to));
    }
}
