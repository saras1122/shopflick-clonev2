package com.shopflick.analytics;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** TC-ANL-15 (F10-AC8): with 10,000 orders, every analytics endpoint answers within 500 ms at p95. */
class AnalyticsPerformanceTest extends IntegrationTest {

    private static final int ORDERS = 10_000;
    private static final int CALLS = 20;

    @Autowired
    private DemoOrderGenerator generator;

    @Test
    void p95StaysUnder500Milliseconds() {
        for (String category : List.of("airpodes", "speakers", "mouse")) {
            jdbc.update("UPDATE products SET category_id = (SELECT id FROM categories WHERE slug = ?) WHERE id = ?",
                    category, product("P " + category, "499.00", 50, false));
        }
        assertThat(generator.generate(ORDERS, 7)).isEqualTo(ORDERS);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM orders", Long.class)).isEqualTo(ORDERS);
        Cookie admin = admin();

        for (String view : List.of("sales", "cities", "categories", "revenue")) {
            for (String range : List.of("7d", "30d", "12m", "5y")) {
                String uri = "/api/admin/analytics/" + view + "?range=" + range;
                mvc.get().uri(uri).cookie(admin).exchange(); // warm-up
                List<Long> millis = new ArrayList<>();
                for (int i = 0; i < CALLS; i++) {
                    long start = System.nanoTime();
                    assertThat(mvc.get().uri(uri).cookie(admin)).hasStatusOk();
                    millis.add((System.nanoTime() - start) / 1_000_000);
                }
                millis.sort(null);
                long p95 = millis.get((int) Math.ceil(CALLS * 0.95) - 1);
                assertThat(p95).as("p95 of %s", uri).isLessThan(500);
            }
        }
    }
}
