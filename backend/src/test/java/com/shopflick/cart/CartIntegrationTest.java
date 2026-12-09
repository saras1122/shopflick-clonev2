package com.shopflick.cart;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.auth.Role;
import com.shopflick.auth.User;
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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** K1–K4 (F4): TC-CART-01…12. */
class CartIntegrationTest extends IntegrationTest {

    private MvcTestResult add(Cookie session, long productId) {
        return mvc.post().uri("/api/cart/items").with(xsrf()).cookie(session).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":" + productId + "}").exchange();
    }

    private MvcTestResult patch(Cookie session, long itemId, String body) {
        return mvc.patch().uri("/api/cart/items/{id}", itemId).with(xsrf()).cookie(session)
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    private long lineId(Cookie session, int index) {
        Number id = com.jayway.jsonpath.JsonPath.read(body(mvc.get().uri("/api/cart").cookie(session).exchange()),
                "$.items[" + index + "].id");
        return id.longValue();
    }

    private static String body(MvcTestResult result) {
        try {
            return result.getResponse().getContentAsString();
        } catch (java.io.UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }

    @Test
    void addReturnsTheCartWithServerTotals() { // TC-CART-01
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        assertThat(add(me, pods)).hasStatus(201).bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.items[0].product.id", v -> v.assertThat().isEqualTo((int) pods))
                .hasPathSatisfying("$.items[0].quantity", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.totalQuantity", v -> v.assertThat().isEqualTo(1));
        assertThat(body(mvc.get().uri("/api/cart").cookie(me).exchange()))
                .contains("\"unitPrice\":1299.00", "\"lineTotal\":1299.00", "\"subtotal\":1299.00");
    }

    @Test
    void guestsAreUnauthenticated() { // TC-CART-02
        long pods = product("Pods", "1299.00", 5, false);
        assertThat(mvc.post().uri("/api/cart/items").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":" + pods + "}")).hasStatus(401);
        assertThat(mvc.get().uri("/api/cart")).hasStatus(401);
        assertThat(mvc.patch().uri("/api/cart/items/1").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"quantity\":2}")).hasStatus(401);
        assertThat(mvc.delete().uri("/api/cart/items/1").with(xsrf())).hasStatus(401);
    }

    @Test
    void aDuplicateIsAConflict() { // TC-CART-03
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        add(me, pods);
        assertThat(add(me, pods)).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("CART_ITEM_EXISTS"));
    }

    @Test
    void simultaneousAddsMakeOneLine() throws Exception { // TC-CART-04
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        ExecutorService pool = Executors.newFixedThreadPool(4);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            Callable<Integer> call = () -> {
                start.await();
                return add(me, pods).getResponse().getStatus();
            };
            results.add(pool.submit(call));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> f : results) {
            statuses.add(f.get());
        }
        pool.shutdown();
        assertThat(statuses).containsOnly(201, 409).containsOnlyOnce(201);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM cart_items", Long.class)).isEqualTo(1);
    }

    @Test
    void outOfStockArchivedAndUnknownProductsCannotBeAdded() { // TC-CART-05
        Cookie me = shopper();
        assertThat(add(me, product("Empty", "10.00", 0, false))).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("OUT_OF_STOCK"));
        assertThat(add(me, product("Old", "10.00", 5, true))).hasStatus(404);
        assertThat(add(me, 999_999)).hasStatus(404);
        assertThat(mvc.post().uri("/api/cart/items").with(xsrf()).cookie(me).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("productId"));
    }

    @Test
    void quantityWithinStockUpdatesTotals() { // TC-CART-06, TC-CART-11
        Cookie me = shopper();
        add(me, product("Pods", "1299.00", 5, false));
        add(me, product("Cam", "100.50", 9, false));
        long first = lineId(me, 0);
        MvcTestResult result = patch(me, first, "{\"quantity\":3}");
        assertThat(result).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].quantity", v -> v.assertThat().isEqualTo(3))
                .hasPathSatisfying("$.totalQuantity", v -> v.assertThat().isEqualTo(4));
        assertThat(body(result)).contains("\"lineTotal\":3897.00", "\"subtotal\":3997.50");
    }

    @Test
    void quantityAboveStockIsRefusedWithTheAvailableCount() { // TC-CART-07
        Cookie me = shopper();
        add(me, product("Pods", "1299.00", 2, false));
        assertThat(patch(me, lineId(me, 0), "{\"quantity\":3}")).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("INSUFFICIENT_STOCK"))
                .hasPathSatisfying("$.detail", v -> v.assertThat().isEqualTo("Only 2 left in stock."))
                .hasPathSatisfying("$.available", v -> v.assertThat().isEqualTo(2));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"quantity\":0}", "{\"quantity\":100}", "{}", "{\"quantity\":\"x\"}"})
    void quantityOutsideOneToNinetyNineIs400(String body) { // TC-CART-08
        Cookie me = shopper();
        add(me, product("Pods", "1299.00", 200, false));
        assertThat(patch(me, lineId(me, 0), body)).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"));
    }

    @Test
    void removeOwnLineThenItIsGone() { // TC-CART-09
        Cookie me = shopper();
        add(me, product("Pods", "1299.00", 5, false));
        long line = lineId(me, 0);
        assertThat(mvc.delete().uri("/api/cart/items/{id}", line).with(xsrf()).cookie(me)).hasStatus(204);
        assertThat(mvc.delete().uri("/api/cart/items/{id}", line).with(xsrf()).cookie(me)).hasStatus(404);
        assertThat(mvc.get().uri("/api/cart").cookie(me)).bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(0))
                .hasPathSatisfying("$.totalQuantity", v -> v.assertThat().isEqualTo(0));
    }

    @Test
    void anotherUsersLineIsNotFoundAndUnchanged() { // TC-CART-10
        User owner = createUser(Role.GENERAL);
        Cookie ownerSession = sessionFor(owner);
        add(ownerSession, product("Pods", "1299.00", 5, false));
        long line = lineId(ownerSession, 0);
        Cookie intruder = shopper();

        assertThat(patch(intruder, line, "{\"quantity\":2}")).hasStatus(404);
        assertThat(mvc.delete().uri("/api/cart/items/{id}", line).with(xsrf()).cookie(intruder)).hasStatus(404);
        assertThat(mvc.delete().uri("/api/cart/items/{id}", line).with(xsrf()).cookie(admin())).hasStatus(404);
        assertThat(mvc.get().uri("/api/cart").cookie(ownerSession)).bodyJson()
                .hasPathSatisfying("$.items[0].quantity", v -> v.assertThat().isEqualTo(1));
        assertThat(mvc.get().uri("/api/cart").cookie(intruder)).bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(0));
    }

    @Test
    void linesShowWhenStockFellOrTheProductWasArchived() { // TC-CART-12
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        long cam = product("Cam", "500.00", 5, false);
        add(me, pods);
        add(me, cam);
        patch(me, lineId(me, 0), "{\"quantity\":4}");
        jdbc.update("UPDATE products SET stock = 2 WHERE id = ?", pods);
        jdbc.update("UPDATE products SET archived = TRUE WHERE id = ?", cam);

        assertThat(mvc.get().uri("/api/cart").cookie(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].available", v -> v.assertThat().isEqualTo(false))
                .hasPathSatisfying("$.items[0].availableStock", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.items[1].available", v -> v.assertThat().isEqualTo(false))
                .hasPathSatisfying("$.items[1].availableStock", v -> v.assertThat().isEqualTo(0));
        assertThat(patch(me, lineId(me, 1), "{\"quantity\":1}")).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.detail", v -> v.assertThat().isEqualTo("This product is no longer available."));
    }

    @Test
    void unsafeRequestsNeedTheCsrfToken() {
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        assertThat(mvc.post().uri("/api/cart/items").cookie(me).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":" + pods + "}")).hasStatus(403);
    }
}
