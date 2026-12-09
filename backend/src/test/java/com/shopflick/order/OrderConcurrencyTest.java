package com.shopflick.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

/** Checkouts at the same moment (ARCHITECTURE §3.3): TC-ORD-13…15. */
class OrderConcurrencyTest extends OrderTestSupport {

    private final ExecutorService pool = Executors.newFixedThreadPool(4);

    @AfterEach
    void stopPool() {
        pool.shutdownNow();
    }

    /** Starts every call at once and returns the HTTP statuses in call order. */
    private List<Integer> together(List<Callable<Integer>> calls) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();
        for (Callable<Integer> call : calls) {
            futures.add(pool.submit(() -> {
                start.await();
                return call.call();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> future : futures) {
            statuses.add(future.get(30, TimeUnit.SECONDS)); // a deadlock would time out here
        }
        return statuses;
    }

    @Test
    void oneShopperCheckingOutTwiceGetsOneOrder() throws Exception { // TC-ORD-13
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        inCart(me, pods, 2);
        List<Integer> statuses = together(List.of(
                () -> checkout(me).getResponse().getStatus(),
                () -> checkout(me).getResponse().getStatus()));
        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        assertThat(count("orders")).isEqualTo(1);
        assertThat(stock(pods)).isEqualTo(3);
    }

    @Test
    void twoShoppersRacingForTheLastUnit() throws Exception { // TC-ORD-14
        Shopper a = newShopper();
        Shopper b = newShopper();
        long pods = product("Pods", "1299.00", 1, false);
        inCart(a, pods, 1);
        inCart(b, pods, 1);
        List<Integer> statuses = together(List.of(
                () -> checkout(a).getResponse().getStatus(),
                () -> checkout(b).getResponse().getStatus()));
        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        assertThat(stock(pods)).isZero();
        assertThat(count("orders")).isEqualTo(1);
    }

    @Test
    void overlappingCartsNeverDeadlock() throws Exception { // TC-ORD-15
        Shopper a = newShopper();
        Shopper b = newShopper();
        long p1 = product("One", "10.00", 100, false);
        long p2 = product("Two", "20.00", 100, false);
        for (int round = 0; round < 20; round++) {
            inCart(a, p1, 1);
            inCart(a, p2, 1);
            inCart(b, p2, 1); // the other way round
            inCart(b, p1, 1);
            List<Integer> statuses = together(List.of(
                    () -> checkout(a).getResponse().getStatus(),
                    () -> checkout(b).getResponse().getStatus()));
            assertThat(statuses).as("round %d", round).containsExactly(201, 201);
        }
        assertThat(count("orders")).isEqualTo(40);
        assertThat(stock(p1)).isEqualTo(60);
        assertThat(stock(p2)).isEqualTo(60);
    }
}
