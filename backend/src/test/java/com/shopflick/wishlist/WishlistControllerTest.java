package com.shopflick.wishlist;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** W1–W5 (F13): TC-WSH-1…11. */
class WishlistControllerTest extends IntegrationTest {

    private MvcTestResult save(Cookie session, Object productId) {
        return mvc.put().uri("/api/wishlist/items/{id}", productId).with(xsrf()).cookie(session).exchange();
    }

    private MvcTestResult remove(Cookie session, Object productId) {
        return mvc.delete().uri("/api/wishlist/items/{id}", productId).with(xsrf()).cookie(session).exchange();
    }

    private MvcTestResult move(Cookie session, Object productId) {
        return mvc.post().uri("/api/wishlist/items/{id}/move-to-cart", productId).with(xsrf()).cookie(session).exchange();
    }

    private MvcTestResult list(Cookie session) {
        return mvc.get().uri("/api/wishlist").cookie(session).exchange();
    }

    private long rows(String where, Object... args) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM wishlist_items WHERE " + where, Long.class, args);
    }

    private void addToCart(Cookie session, long productId) {
        assertThat(mvc.post().uri("/api/cart/items").with(xsrf()).cookie(session).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":" + productId + "}")).hasStatus(201);
    }

    @Test
    void saveThenListShowsTheItemWithLivePrices() { // TC-WSH-1
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        assertThat(save(me, pods)).hasStatus(204);
        assertThat(list(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.items[0].product.id", v -> v.assertThat().isEqualTo((int) pods))
                .hasPathSatisfying("$.items[0].product.sellingPrice", v -> v.assertThat().isEqualTo(1299.00))
                .hasPathSatisfying("$.items[0].available", v -> v.assertThat().isEqualTo(true))
                .hasPathSatisfying("$.items[0].savedAt", v -> v.assertThat().isNotNull())
                .hasPathSatisfying("$.size", v -> v.assertThat().isEqualTo(24))
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(1));

        jdbc.update("UPDATE products SET selling_price = 999.00, archived = TRUE WHERE id = ?", pods);
        assertThat(list(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].product.sellingPrice", v -> v.assertThat().isEqualTo(999.00))
                .hasPathSatisfying("$.items[0].available", v -> v.assertThat().isEqualTo(false));
    }

    @Test
    void listIsNewestFirstAndPaged() { // TC-WSH-1 (F13-AC6)
        Cookie me = shopper();
        long first = product("First", "10.00", 5, false);
        long second = product("Second", "20.00", 0, false);
        long third = product("Third", "30.00", 5, false);
        save(me, first);
        clock.advance(java.time.Duration.ofSeconds(1));
        save(me, second);
        clock.advance(java.time.Duration.ofSeconds(1));
        save(me, third);

        assertThat(mvc.get().uri("/api/wishlist?page=0&size=2").cookie(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].product.id", v -> v.assertThat().isEqualTo((int) third))
                .hasPathSatisfying("$.items[1].product.id", v -> v.assertThat().isEqualTo((int) second))
                .hasPathSatisfying("$.items[1].product.inStock", v -> v.assertThat().isEqualTo(false))
                .hasPathSatisfying("$.totalPages", v -> v.assertThat().isEqualTo(2));
        assertThat(mvc.get().uri("/api/wishlist?page=1&size=2").cookie(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].product.id", v -> v.assertThat().isEqualTo((int) first));
    }

    @Test
    void savingTwiceKeepsOneRow() { // TC-WSH-2
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        assertThat(save(me, pods)).hasStatus(204);
        assertThat(save(me, pods)).hasStatus(204);
        assertThat(rows("product_id = ?", pods)).isEqualTo(1);
    }

    @Test
    void archivedUnknownAndMalformedProductsAreNotFoundButOutOfStockCanBeSaved() { // TC-WSH-3
        Cookie me = shopper();
        assertThat(save(me, product("Old", "10.00", 5, true))).hasStatus(404).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("NOT_FOUND"));
        assertThat(save(me, 999_999)).hasStatus(404);
        assertThat(save(me, "abc")).hasStatus(404);
        assertThat(save(me, "-1")).hasStatus(404);
        assertThat(rows("1 = 1")).isZero();

        assertThat(save(me, product("Empty", "10.00", 0, false))).hasStatus(204);
        assertThat(rows("1 = 1")).isEqualTo(1);
    }

    @Test
    void theHundredFirstSaveIsAConflict() { // TC-WSH-4
        User owner = createUser(Role.GENERAL);
        Cookie me = sessionFor(owner);
        long last = 0;
        for (int i = 0; i < WishlistService.MAX_ITEMS; i++) {
            last = product("P" + i, "10.00", 5, false);
            jdbc.update("INSERT INTO wishlist_items (user_id, product_id, created_at) VALUES (?, ?, ?)",
                    owner.getId(), last, java.sql.Timestamp.from(clock.instant()));
        }
        assertThat(save(me, product("Extra", "10.00", 5, false))).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("WISHLIST_FULL"));
        assertThat(save(me, last)).as("re-saving a saved product is still idempotent").hasStatus(204);
        assertThat(rows("user_id = ?", owner.getId())).isEqualTo(WishlistService.MAX_ITEMS);
        assertThat(mvc.get().uri("/api/wishlist/ids").cookie(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.productIds.length()", v -> v.assertThat().isEqualTo(WishlistService.MAX_ITEMS));
    }

    @ParameterizedTest
    @ValueSource(strings = {"size=101", "size=0", "page=-1", "size=abc"})
    void pageOrSizeOutOfRangeIs400(String query) { // TC-WSH-5
        assertThat(mvc.get().uri("/api/wishlist?" + query).cookie(shopper())).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"));
    }

    @Test
    void guestsAreUnauthenticatedAndWritesNeedTheCsrfToken() { // TC-WSH-6
        long pods = product("Pods", "1299.00", 5, false);
        assertThat(mvc.get().uri("/api/wishlist")).hasStatus(401);
        assertThat(mvc.get().uri("/api/wishlist/ids")).hasStatus(401);
        assertThat(mvc.put().uri("/api/wishlist/items/{id}", pods).with(xsrf())).hasStatus(401);
        assertThat(mvc.delete().uri("/api/wishlist/items/{id}", pods).with(xsrf())).hasStatus(401);
        assertThat(mvc.post().uri("/api/wishlist/items/{id}/move-to-cart", pods).with(xsrf())).hasStatus(401);

        Cookie me = shopper();
        assertThat(mvc.put().uri("/api/wishlist/items/{id}", pods).cookie(me)).hasStatus(403);
        assertThat(mvc.delete().uri("/api/wishlist/items/{id}", pods).cookie(me)).hasStatus(403);
        assertThat(mvc.post().uri("/api/wishlist/items/{id}/move-to-cart", pods).cookie(me)).hasStatus(403);
        assertThat(rows("1 = 1")).isZero();
    }

    @Test
    void anotherUsersSavedProductIsNotFoundAndUntouched() { // TC-WSH-7
        User owner = createUser(Role.GENERAL);
        Cookie ownerSession = sessionFor(owner);
        long pods = product("Pods", "1299.00", 5, false);
        save(ownerSession, pods);
        Cookie intruder = shopper();

        assertThat(remove(intruder, pods)).hasStatus(404);
        assertThat(move(intruder, pods)).hasStatus(404);
        assertThat(remove(admin(), pods)).hasStatus(404);
        assertThat(rows("user_id = ? AND product_id = ?", owner.getId(), pods)).isEqualTo(1);
        assertThat(list(intruder)).bodyJson().hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(0));
        assertThat(mvc.get().uri("/api/cart").cookie(intruder)).bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(0));
    }

    @Test
    void removeOwnItemThenItIsGone() { // TC-WSH-7 (F13-AC11: a second remove is a 404)
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        save(me, pods);
        assertThat(remove(me, pods)).hasStatus(204);
        assertThat(remove(me, pods)).hasStatus(404);
        assertThat(remove(me, "abc")).hasStatus(404);
        assertThat(rows("1 = 1")).isZero();
    }

    @Test
    void moveAddsOneUnitAndRemovesTheItem() { // TC-WSH-8
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        save(me, pods);
        assertThat(move(me, pods)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.items[0].product.id", v -> v.assertThat().isEqualTo((int) pods))
                .hasPathSatisfying("$.items[0].quantity", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.totalQuantity", v -> v.assertThat().isEqualTo(1));
        assertThat(list(me)).bodyJson().hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(0));
        assertThat(jdbc.queryForObject("SELECT stock FROM products WHERE id = ?", Integer.class, pods)).isEqualTo(5);
    }

    @Test
    void moveOfAProductAlreadyInTheCartKeepsTheQuantity() { // TC-WSH-9
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        addToCart(me, pods);
        mvc.patch().uri("/api/cart/items/{id}", jdbc.queryForObject("SELECT id FROM cart_items", Long.class))
                .with(xsrf()).cookie(me).contentType(MediaType.APPLICATION_JSON).content("{\"quantity\":2}").exchange();
        save(me, pods);

        assertThat(move(me, pods)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.items[0].quantity", v -> v.assertThat().isEqualTo(2));
        assertThat(rows("1 = 1")).isZero();
    }

    @Test
    void moveOutOfStockOrArchivedKeepsTheItem() { // TC-WSH-10
        Cookie me = shopper();
        long empty = product("Empty", "10.00", 0, false);
        long old = product("Old", "10.00", 5, false);
        save(me, empty);
        save(me, old);
        jdbc.update("UPDATE products SET archived = TRUE WHERE id = ?", old);

        assertThat(move(me, empty)).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("OUT_OF_STOCK"));
        assertThat(move(me, old)).hasStatus(404);
        assertThat(rows("1 = 1")).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM cart_items", Long.class)).isZero();
    }

    @Test
    void idsListsTheSavedProducts() { // TC-WSH-11
        Cookie me = shopper();
        long pods = product("Pods", "1299.00", 5, false);
        long cam = product("Cam", "500.00", 5, false);
        assertThat(mvc.get().uri("/api/wishlist/ids").cookie(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.productIds.length()", v -> v.assertThat().isEqualTo(0));
        save(me, pods);
        clock.advance(java.time.Duration.ofSeconds(1));
        save(me, cam);
        save(shopper(), product("Theirs", "1.00", 1, false));
        assertThat(mvc.get().uri("/api/wishlist/ids").cookie(me)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.productIds", v -> v.assertThat().asInstanceOf(
                        org.assertj.core.api.InstanceOfAssertFactories.LIST).containsExactly((int) cam, (int) pods));
    }
}
