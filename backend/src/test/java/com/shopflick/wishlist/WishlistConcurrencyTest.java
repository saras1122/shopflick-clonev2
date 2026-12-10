package com.shopflick.wishlist;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;

/** TC-WSH-13 (F13-AC2): simultaneous saves of one product leave one row and never answer 500. */
class WishlistConcurrencyTest extends IntegrationTest {

    @Test
    void simultaneousSavesLeaveOneRow() throws Exception {
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        try (ExecutorService pool = Executors.newFixedThreadPool(4)) {
            for (int i = 0; i < 4; i++) {
                Callable<Integer> call = () -> {
                    start.await();
                    return mvc.put().uri("/api/wishlist/items/{id}", pods).with(xsrf()).cookie(me).exchange()
                            .getResponse().getStatus();
                };
                results.add(pool.submit(call));
            }
            start.countDown();
            List<Integer> statuses = new ArrayList<>();
            for (Future<Integer> f : results) {
                statuses.add(f.get());
            }
            assertThat(statuses).containsOnly(204);
        }
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM wishlist_items", Long.class)).isEqualTo(1);
    }
}
