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

/** Checkouts and buy-again calls at the same moment (ARCHITECTURE §3.3): TC-ORD-13…15 and TC-ORD-36. */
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

    @Test
    void twoBuyAgainCallsAtOnceLeaveOneLinePerProduct() throws Exception { // TC-ORD-36 (F15-AC4)
        Shopper me = newShopper();
        long p1 = product("One", "10.00", 100, false);
        long p2 = product("Two", "20.00", 100, false);
        inCart(me, p1, 2);
        inCart(me, p2, 1);
        long id = ((Number) com.jayway.jsonpath.JsonPath.read(body(checkout(me)), "$.id")).longValue();
        for (int round = 0; round < 10; round++) {
            jdbc.update("DELETE FROM cart_items WHERE user_id = ?", me.id());
            List<String> bodies = new ArrayList<>();
            List<Integer> statuses = together(List.of(
                    () -> record(bodies, buyAgain(me, id)),
                    () -> record(bodies, buyAgain(me, id))));
            assertThat(statuses).as("round %d", round).containsExactly(200, 200);
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM cart_items WHERE user_id = ?", Long.class, me.id()))
                    .as("round %d", round).isEqualTo(2);
            assertThat(cartQuantity(me, p1)).isEqualTo(2);
            // One call added both products; the other found them already in the cart.
            assertThat(bodies).as("round %d", round).anySatisfy(b -> assertThat(b).contains("\"skipped\":[]"))
                    .anySatisfy(b -> assertThat(b).contains("\"added\":[]").contains("ALREADY_IN_CART"));
        }
    }

    private static synchronized int record(List<String> bodies, org.springframework.test.web.servlet.assertj.MvcTestResult result) {
        bodies.add(body(result));
        return result.getResponse().getStatus();
    }
}
