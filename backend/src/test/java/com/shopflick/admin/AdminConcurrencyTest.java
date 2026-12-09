package com.shopflick.admin;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.auth.Role;
import com.shopflick.auth.UserAdminService;
import com.shopflick.common.ApiException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** Two admins at the same moment: TC-ADM-P-09 and the last-admin race behind TC-ADM-U-06. */
class AdminConcurrencyTest extends AdminTestSupport {

    private final ExecutorService pool = Executors.newFixedThreadPool(2);

    @Autowired
    private UserAdminService userAdmin;

    @AfterEach
    void stopPool() {
        pool.shutdownNow();
    }

    private <T> List<T> together(List<Callable<T>> calls) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        List<Future<T>> futures = new ArrayList<>();
        for (Callable<T> call : calls) {
            futures.add(pool.submit(() -> {
                start.await();
                return call.call();
            }));
        }
        start.countDown();
        List<T> results = new ArrayList<>();
        for (Future<T> future : futures) {
            results.add(future.get(30, TimeUnit.SECONDS));
        }
        return results;
    }

    @Test
    void twoAdminsSavingOneProductGetOneSuccessAndOneConflict() throws Exception { // TC-ADM-P-09
        Admin a = newAdmin();
        Admin b = newAdmin();
        long id = createdId(createProduct(a, productJson()));
        String image = storedImage();
        for (int round = 0; round < 5; round++) {
            long version = jdbc.queryForObject("SELECT version FROM products WHERE id = ?", Long.class, id);
            // New names every round, so both saves really change the product.
            String bodyA = productJson(Map.of("name", "From A " + round, "imageIds", java.util.List.of(image),
                    "version", version));
            String bodyB = productJson(Map.of("name", "From B " + round, "imageIds", java.util.List.of(image),
                    "version", version));
            List<Integer> statuses = together(List.of(
                    () -> updateProduct(a, id, bodyA).getResponse().getStatus(),
                    () -> updateProduct(b, id, bodyB).getResponse().getStatus()));
            assertThat(statuses).containsExactlyInAnyOrder(200, 409);
            assertThat(jdbc.queryForObject("SELECT version FROM products WHERE id = ?", Long.class, id))
                    .isEqualTo(version + 1);
        }
    }

    @Test
    void twoAdminsDemotingEachOtherLeaveOneAdmin() throws Exception { // TC-ADM-U-06
        for (int round = 0; round < 5; round++) {
            jdbc.update("DELETE FROM users");
            Admin a = newAdmin();
            Admin b = newAdmin();
            List<String> outcomes = together(List.of(
                    () -> outcome(() -> userAdmin.changeRole(a.id(), b.id(), Role.GENERAL)),
                    () -> outcome(() -> userAdmin.changeRole(b.id(), a.id(), Role.GENERAL))));
            assertThat(outcomes).containsExactlyInAnyOrder("OK", "LAST_ADMIN");
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE role = 'ADMIN'", Long.class))
                    .isEqualTo(1);
        }
    }

    private static String outcome(Runnable call) {
        try {
            call.run();
            return "OK";
        } catch (ApiException e) {
            return e.code().name();
        }
    }
}
