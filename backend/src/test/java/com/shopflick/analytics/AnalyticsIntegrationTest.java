package com.shopflick.analytics;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import com.shopflick.auth.Role;
import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.support.GeneratedKeyHolder;

/** N1–N4 (F10-AC2…6): TC-ANL-02…12. TC-ANL-01 is in AdminSecurityIntegrationTest. */
class AnalyticsIntegrationTest extends IntegrationTest {

    /** 12:00 in India on 9 December 2026. */
    private static final Instant NOW = Instant.parse("2026-12-09T06:30:00Z");

    private Cookie admin;
    private long userId;
    private long productId;

    record Line(String category, int quantity, String unitPrice) {
    }

    @BeforeEach
    void setUp() {
        clock.set(NOW);
        admin = admin();
        userId = createUser(Role.GENERAL).getId();
        productId = product("Pods", "100.00", 5, false);
    }

    /** Inserts an order created at {@code at} (UTC) with the given lines; the fee is always 100. */
    private long order(String at, String status, String city, Line... lines) {
        int units = 0;
        BigDecimal subtotal = BigDecimal.ZERO;
        for (Line line : lines) {
            units += line.quantity();
            subtotal = subtotal.add(new BigDecimal(line.unitPrice()).multiply(BigDecimal.valueOf(line.quantity())));
        }
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        Timestamp when = Timestamp.from(Instant.parse(at));
        int itemCount = units;
        BigDecimal sub = subtotal;
        jdbc.update(connection -> {
            var s = connection.prepareStatement("""
                    INSERT INTO orders (order_number, user_id, status, ship_full_name, ship_email, ship_mobile,
                                        ship_address, ship_pincode, ship_city, item_count, subtotal, fee, fee_label,
                                        total, estimated_delivery, created_at, updated_at)
                    VALUES (?, ?, ?, 'A', 'a@example.com', '9876543210', 'X', '110001', ?, ?, ?, 100, 'Tax', ?,
                            DATE '2026-12-31', ?, ?)""", new String[] {"ID"});
            s.setString(1, "SF-T-" + System.nanoTime() % 100_000_000_000L);
            s.setLong(2, userId);
            s.setString(3, status);
            s.setString(4, city);
            s.setInt(5, itemCount);
            s.setBigDecimal(6, sub);
            s.setBigDecimal(7, sub.add(new BigDecimal("100")));
            s.setTimestamp(8, when);
            s.setTimestamp(9, when);
            return s;
        }, keys);
        long id = keys.getKey().longValue();
        for (Line line : lines) {
            BigDecimal price = new BigDecimal(line.unitPrice());
            jdbc.update("""
                    INSERT INTO order_items (order_id, product_id, product_name, category_slug, unit_price, quantity,
                                             line_total) VALUES (?, ?, 'Pods', ?, ?, ?, ?)""",
                    id, productId, line.category(), price, line.quantity(),
                    price.multiply(BigDecimal.valueOf(line.quantity())));
        }
        return id;
    }

    private long order(String at, String status, String city) {
        return order(at, status, city, new Line("airpodes", 1, "100.00"));
    }

    private String get(String view, String range) {
        var result = mvc.get().uri("/api/admin/analytics/" + view + "?range=" + range).cookie(admin).exchange();
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        try {
            return result.getResponse().getContentAsString();
        } catch (java.io.UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }

    private static <T> T read(String json, String path) {
        return JsonPath.read(json, path);
    }

    @Test
    void anUnknownRangeIs400() { // TC-ANL-02
        for (String view : List.of("sales", "cities", "categories", "revenue")) {
            assertThat(mvc.get().uri("/api/admin/analytics/" + view + "?range=1w").cookie(admin)).hasStatus(400)
                    .bodyJson().hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("range"));
        }
        assertThat(read(get("sales", "7d"), "$.range").toString()).isEqualTo("7d");
        assertThat(mvc.get().uri("/api/admin/analytics/sales").cookie(admin)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.range", v -> v.assertThat().isEqualTo("7d"));
    }

    @Test
    void sevenDaysEndTodayWithZerosFilled() { // TC-ANL-03
        order("2026-12-09T05:00:00Z", "PENDING", "Delhi");
        order("2026-12-09T06:00:00Z", "DELIVERED", "Delhi");
        order("2026-12-06T10:00:00Z", "SHIPPED", "Delhi");
        order("2026-12-02T10:00:00Z", "SHIPPED", "Delhi"); // 8th day back: outside
        String json = get("sales", "7d");
        assertThat(read(json, "$.buckets[*].label").toString()).isEqualTo(
                "[\"2026-12-03\",\"2026-12-04\",\"2026-12-05\",\"2026-12-06\",\"2026-12-07\",\"2026-12-08\",\"2026-12-09\"]");
        assertThat(read(json, "$.buckets[*].orders").toString()).isEqualTo("[0,0,0,1,0,0,2]");
    }

    @Test
    void thirtyDaysCountRealData() { // TC-ANL-04
        order("2026-11-10T06:00:00Z", "DELIVERED", "Delhi"); // 30th day back, first bucket
        order("2026-11-09T06:00:00Z", "DELIVERED", "Delhi"); // 31st: outside
        String json = get("sales", "30d");
        List<String> labels = read(json, "$.buckets[*].label");
        assertThat(labels).hasSize(30).startsWith("2026-11-10").endsWith("2026-12-09");
        assertThat(read(json, "$.buckets[0].orders").toString()).isEqualTo("1");
        assertThat(read(json, "$.buckets[*].orders").toString().chars().filter(c -> c == '1').count()).isEqualTo(1);
    }

    @Test
    void twelveMonthsUseYearMonthLabels() { // TC-ANL-05
        order("2026-01-01T00:00:00Z", "DELIVERED", "Delhi"); // 05:30 IST, 1 Jan
        order("2025-12-31T18:00:00Z", "DELIVERED", "Delhi"); // 23:30 IST, 31 Dec: outside
        order("2026-12-01T06:00:00Z", "DELIVERED", "Delhi");
        String json = get("sales", "12m");
        List<String> labels = read(json, "$.buckets[*].label");
        assertThat(labels).hasSize(12).startsWith("2026-01").endsWith("2026-12");
        assertThat(read(json, "$.buckets[*].orders").toString()).isEqualTo("[1,0,0,0,0,0,0,0,0,0,0,1]");
    }

    @Test
    void fiveYearsUseYearLabels() { // TC-ANL-06
        order("2022-03-01T06:00:00Z", "DELIVERED", "Delhi");
        order("2021-12-31T06:00:00Z", "DELIVERED", "Delhi"); // outside
        order("2024-06-01T06:00:00Z", "DELIVERED", "Delhi");
        String json = get("sales", "5y");
        assertThat(read(json, "$.buckets[*].label").toString()).isEqualTo("[\"2022\",\"2023\",\"2024\",\"2025\",\"2026\"]");
        assertThat(read(json, "$.buckets[*].orders").toString()).isEqualTo("[1,0,1,0,0]");
    }

    @Test
    void cancelledOrdersNeverCount() { // TC-ANL-07
        order("2026-12-09T05:00:00Z", "CANCELLED", "Delhi", new Line("speakers", 2, "500.00"));
        order("2026-12-09T05:00:00Z", "PENDING", "Pune", new Line("airpodes", 1, "100.00"));
        assertThat(read(get("sales", "7d"), "$.buckets[6].orders").toString()).isEqualTo("1");
        assertThat(read(get("cities", "7d"), "$.slices[*].label").toString()).isEqualTo("[\"Pune\"]");
        assertThat(read(get("categories", "7d"), "$.slices[*].label").toString()).doesNotContain("Speakers");
        assertThat(read(get("revenue", "7d"), "$.buckets[6].revenue").toString()).isEqualTo("100.0");
    }

    @Test
    void unitsAreItemCounts() { // TC-ANL-08
        order("2026-12-09T05:00:00Z", "PENDING", "Delhi", new Line("airpodes", 2, "100.00"), new Line("mouse", 3, "50.00"));
        order("2026-12-09T05:30:00Z", "SHIPPED", "Delhi", new Line("mouse", 1, "50.00"));
        String json = get("sales", "7d");
        assertThat(read(json, "$.buckets[6].orders").toString()).isEqualTo("2");
        assertThat(read(json, "$.buckets[6].units").toString()).isEqualTo("6");
    }

    @Test
    void daysAreIndianDays() { // TC-ANL-09
        order("2026-12-08T18:29:00Z", "PENDING", "Delhi"); // 23:59 IST on the 8th
        order("2026-12-08T18:31:00Z", "PENDING", "Delhi"); // 00:01 IST on the 9th
        assertThat(read(get("sales", "7d"), "$.buckets[*].orders").toString()).isEqualTo("[0,0,0,0,0,1,1]");
        // 06:30Z on the 9th is still the 9th in India, and the window ends at midnight India time.
        clock.set(Instant.parse("2026-12-09T18:31:00Z"));
        admin = admin(); // a session from the new "now"
        assertThat(read(get("sales", "7d"), "$.buckets[6].label").toString()).isEqualTo("2026-12-10");
    }

    @Test
    void citiesMergeAndKeepTheTopTen() { // TC-ANL-10
        order("2026-12-09T05:00:00Z", "PENDING", "Pune");
        order("2026-12-09T05:00:00Z", "PENDING", " pune ");
        order("2026-12-09T05:00:00Z", "PENDING", "PUNE");
        List<String> others = List.of("Agra", "Bhopal", "Chennai", "Delhi", "Erode", "Goa", "Hisar", "Indore",
                "Jaipur", "Kochi", "Lucknow");
        for (int i = 0; i < others.size(); i++) {
            for (int n = 0; n <= (i == 0 ? 1 : 0); n++) {
                order("2026-12-09T05:00:00Z", "PENDING", others.get(i));
            }
        }
        String json = get("cities", "7d");
        List<String> labels = read(json, "$.slices[*].label");
        assertThat(labels).hasSize(11).startsWith("PUNE", "Agra").endsWith("Other");
        assertThat(read(json, "$.slices[0].orders").toString()).isEqualTo("3");
        assertThat(read(json, "$.slices[10].orders").toString()).isEqualTo("2");
    }

    @Test
    void categoriesComeFromTheItemSnapshots() { // TC-ANL-11
        order("2026-12-09T05:00:00Z", "DELIVERED", "Delhi", new Line("speakers", 3, "500.00"),
                new Line("airpodes", 1, "100.00"));
        // Moving the product to another category later does not move past sales.
        jdbc.update("UPDATE products SET category_id = (SELECT id FROM categories WHERE slug = 'mouse') WHERE id = ?",
                productId);
        String json = get("categories", "7d");
        List<Map<String, Object>> slices = read(json, "$.slices");
        assertThat(slices).extracting(s -> s.get("label") + "=" + s.get("units"))
                .containsExactly("Speakers=3", "Airpodes=1");
    }

    @Test
    void revenueIsTheSumOfSubtotals() { // TC-ANL-12
        order("2026-12-09T05:00:00Z", "DELIVERED", "Delhi", new Line("speakers", 3, "500.00"),
                new Line("airpodes", 2, "99.50"));
        order("2026-12-09T06:00:00Z", "PENDING", "Delhi", new Line("speakers", 1, "500.00"));
        jdbc.update("UPDATE products SET selling_price = 1, mrp = 1 WHERE id = ?", productId);
        String json = get("revenue", "7d");
        assertThat(json).contains("{\"label\":\"2026-12-09\",\"revenue\":2199.00}");
        assertThat(json).contains("{\"label\":\"2026-12-03\",\"revenue\":0.00}");
        assertThat(read(get("revenue", "12m"), "$.buckets[11].revenue").toString()).isEqualTo("2199.0");
    }
}
