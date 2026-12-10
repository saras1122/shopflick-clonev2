package com.shopflick.order;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** R1–R3 (F9): TC-ADM-O-02…11. TC-ADM-O-01 is in AdminSecurityIntegrationTest. */
class AdminOrderIntegrationTest extends OrderTestSupport {

    private record Admin(long id, Cookie session) {
    }

    private Admin newAdmin() {
        User user = createUser(Role.ADMIN);
        return new Admin(user.getId(), sessionFor(user));
    }

    private MvcTestResult change(Admin admin, long orderId, String status, long version) {
        return mvc.patch().uri("/api/admin/orders/" + orderId + "/status").with(xsrf()).cookie(admin.session())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"" + status + "\",\"version\":" + version + "}").exchange();
    }

    private long version(long orderId) {
        return jdbc.queryForObject("SELECT version FROM orders WHERE id = ?", Long.class, orderId);
    }

    @Test
    void listsEveryOrderNewestFirstWithCustomerDetails() { // TC-ADM-O-02
        Admin admin = newAdmin();
        Shopper a = newShopper();
        Shopper b = newShopper();
        long pods = product("Pods", "100.00", 100, false);
        long[] ids = new long[22];
        for (int i = 0; i < ids.length; i++) {
            ids[i] = placeOrder(i % 2 == 0 ? a : b, pods);
            clock.advance(Duration.ofMinutes(1));
        }
        assertThat(mvc.get().uri("/api/admin/orders").cookie(admin.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(22))
                .hasPathSatisfying("$.size", v -> v.assertThat().isEqualTo(20))
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(20))
                .hasPathSatisfying("$.items[0].id", v -> v.assertThat().isEqualTo((int) ids[21]))
                .hasPathSatisfying("$.items[0].customer.id", v -> v.assertThat().isEqualTo((int) b.id()))
                .hasPathSatisfying("$.items[0].customer.email", v -> v.assertThat().asString().endsWith("@example.com"))
                .hasPathSatisfying("$.items[0].city", v -> v.assertThat().isEqualTo("Delhi"))
                .hasPathSatisfying("$.items[0].pincode", v -> v.assertThat().isEqualTo("110001"))
                .hasPathSatisfying("$.items[0].itemCount", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.items[0].total", v -> v.assertThat().isEqualTo(200.0));
    }

    @Test
    void sortsByOrderDateOldestOrNewestFirstAndRejectsOtherSorts() { // TC-ADM-O-15
        Admin admin = newAdmin();
        Shopper shopper = newShopper();
        long pods = product("Pods", "100.00", 100, false);
        long[] ids = new long[3];
        for (int i = 0; i < ids.length; i++) {
            ids[i] = placeOrder(shopper, pods);
            clock.advance(Duration.ofMinutes(1));
        }
        assertThat(mvc.get().uri("/api/admin/orders").param("sort", "oldest").cookie(admin.session())).hasStatusOk()
                .bodyJson().extractingPath("$.items[*].id").asArray()
                .containsExactly((int) ids[0], (int) ids[1], (int) ids[2]);
        assertThat(mvc.get().uri("/api/admin/orders").param("sort", "newest").cookie(admin.session())).hasStatusOk()
                .bodyJson().extractingPath("$.items[*].id").asArray()
                .containsExactly((int) ids[2], (int) ids[1], (int) ids[0]);
        assertThat(mvc.get().uri("/api/admin/orders").param("sort", "total").cookie(admin.session())).hasStatus(400);
        assertThat(mvc.get().uri("/api/admin/orders").param("sort", "oldest").cookie(shopper.session())).hasStatus(403);
    }

    @Test
    void filtersByStatusesAndSearchesNumberAndEmail() { // TC-ADM-O-03, TC-ADM-O-04
        Admin admin = newAdmin();
        Shopper me = newShopper();
        long pods = product("Pods", "100.00", 100, false);
        long pending = placeOrder(me, pods);
        long shipped = placeOrder(me, pods);
        long delivered = placeOrder(me, pods);
        setStatus(shipped, OrderStatus.SHIPPED);
        setStatus(delivered, OrderStatus.DELIVERED);
        String accountEmail = userRepository.findById(me.id()).orElseThrow().getEmail();
        String number = jdbc.queryForObject("SELECT order_number FROM orders WHERE id = ?", String.class, shipped);

        assertThat(mvc.get().uri("/api/admin/orders?status=SHIPPED&status=DELIVERED").cookie(admin.session()))
                .bodyJson().hasPathSatisfying("$.items[*].id",
                        v -> v.assertThat().asList().containsExactly((int) delivered, (int) shipped));
        assertThat(mvc.get().uri("/api/admin/orders").param("q", number.toLowerCase()).cookie(admin.session()))
                .bodyJson().hasPathSatisfying("$.items[*].id", v -> v.assertThat().asList().containsExactly((int) shipped));
        assertThat(mvc.get().uri("/api/admin/orders").param("q", accountEmail.toUpperCase()).cookie(admin.session()))
                .bodyJson().hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(3));
        assertThat(mvc.get().uri("/api/admin/orders").param("q", "asha@example").param("status", "PENDING")
                .cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.items[*].id", v -> v.assertThat().asList().containsExactly((int) pending));
        assertThat(mvc.get().uri("/api/admin/orders").param("q", "nobody").cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(0));
        assertThat(mvc.get().uri("/api/admin/orders?status=LOST").cookie(admin.session())).hasStatus(400);
        assertThat(mvc.get().uri("/api/admin/orders?size=51").cookie(admin.session())).hasStatus(400);
    }

    @Test
    void anEmptyStatusValueMeansNoFilterInsteadOfAServerError() { // #33
        Admin admin = newAdmin();
        Shopper me = newShopper();
        placeOrder(me, product("Pods", "100.00", 10, false));
        assertThat(mvc.get().uri("/api/admin/orders?status=PENDING&status=").cookie(admin.session())).hasStatusOk()
                .bodyJson().extractingPath("$.totalItems").isEqualTo(1);
        assertThat(mvc.get().uri("/api/admin/orders?status=").cookie(admin.session())).hasStatusOk();
    }

    @Test
    void detailHasItemsShippingHistoryCustomerAndAllowedMoves() { // TC-ADM-O-05
        Admin admin = newAdmin();
        Shopper me = newShopper();
        long id = placeOrder(me, product("Pods", "100.00", 5, false));
        assertThat(mvc.get().uri("/api/admin/orders/" + id).cookie(admin.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].name", v -> v.assertThat().isEqualTo("Pods"))
                .hasPathSatisfying("$.shipping.fullName", v -> v.assertThat().isEqualTo("Asha Rao"))
                .hasPathSatisfying("$.history[0].to", v -> v.assertThat().isEqualTo("PENDING"))
                .hasPathSatisfying("$.customer.id", v -> v.assertThat().isEqualTo((int) me.id()))
                .hasPathSatisfying("$.version", v -> v.assertThat().isEqualTo(0))
                .hasPathSatisfying("$.allowedStatuses", v -> v.assertThat().asList()
                        .containsExactly("SHIPPED", "IN_TRANSIT", "DELIVERED", "CANCELLED"));
        assertThat(mvc.get().uri("/api/admin/orders/999999").cookie(admin.session())).hasStatus(404);
    }

    @Test
    void shippingRecordsTheAdmin() { // TC-ADM-O-06
        Admin admin = newAdmin();
        long id = placeOrder(newShopper(), product("Pods", "100.00", 5, false));
        assertThat(change(admin, id, "SHIPPED", 0)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo("SHIPPED"))
                .hasPathSatisfying("$.version", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.history[1].from", v -> v.assertThat().isEqualTo("PENDING"))
                .hasPathSatisfying("$.history[1].by", v -> v.assertThat().isEqualTo("ADMIN"))
                .hasPathSatisfying("$.allowedStatuses", v -> v.assertThat().asList()
                        .containsExactly("IN_TRANSIT", "DELIVERED", "CANCELLED"));
        assertThat(jdbc.queryForObject("SELECT actor_user_id FROM order_status_history WHERE order_id = ? "
                + "AND to_status = 'SHIPPED'", Long.class, id)).isEqualTo(admin.id());
    }

    @Test
    void stepsMayBeSkippedButNeverReversed() { // TC-ADM-O-07, TC-ADM-O-08
        Admin admin = newAdmin();
        long pods = product("Pods", "100.00", 5, false);
        long delivered = placeOrder(newShopper(), pods);
        assertThat(change(admin, delivered, "DELIVERED", 0)).hasStatusOk();
        assertThat(change(admin, delivered, "SHIPPED", 1)).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("INVALID_STATUS_TRANSITION"))
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo("DELIVERED"));
        assertThat(change(admin, delivered, "CANCELLED", 1)).hasStatus(409);

        long cancelled = placeOrder(newShopper(), pods);
        assertThat(change(admin, cancelled, "CANCELLED", 0)).hasStatusOk();
        assertThat(change(admin, cancelled, "PENDING", 1)).hasStatus(409);

        long inTransit = placeOrder(newShopper(), pods);
        assertThat(change(admin, inTransit, "IN_TRANSIT", 0)).hasStatusOk();
        assertThat(change(admin, inTransit, "CANCELLED", 1)).hasStatus(409);
        assertThat(change(admin, inTransit, "IN_TRANSIT", 1)).hasStatus(409);
        assertThat(change(admin, inTransit, "LOST", 1)).hasStatus(400);
    }

    @Test
    void cancellingAShippedOrderRestocks() { // TC-ADM-O-09
        Admin admin = newAdmin();
        long pods = product("Pods", "100.00", 5, false);
        Shopper me = newShopper();
        inCart(me, pods, 3);
        long id = ((Number) JsonPath.read(body(checkout(me)), "$.id")).longValue();
        assertThat(stock(pods)).isEqualTo(2);
        assertThat(change(admin, id, "SHIPPED", 0)).hasStatusOk();
        assertThat(change(admin, id, "CANCELLED", 1)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo("CANCELLED"))
                .hasPathSatisfying("$.allowedStatuses", v -> v.assertThat().asList().isEmpty());
        assertThat(stock(pods)).isEqualTo(5);
    }

    @Test
    void aStaleVersionIsRefused() { // TC-ADM-O-10
        Admin admin = newAdmin();
        Shopper me = newShopper();
        long id = placeOrder(me, product("Pods", "100.00", 5, false));
        // The shopper cancels while the admin's page still shows version 0.
        assertThat(mvc.post().uri("/api/orders/" + id + "/cancel").with(xsrf()).cookie(me.session())).hasStatusOk();
        assertThat(change(admin, id, "SHIPPED", 0)).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("CONCURRENT_UPDATE"));
        assertThat(version(id)).isEqualTo(1);
        assertThat(change(admin, 999_999, "SHIPPED", 0)).hasStatus(404);
        assertThat(mvc.patch().uri("/api/admin/orders/" + id + "/status").with(xsrf()).cookie(admin.session())
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"SHIPPED\"}")).hasStatus(400);
    }

    @Test
    void statusChangesMoveOrdersBetweenTheShoppersTabs() { // TC-ADM-O-11
        Admin admin = newAdmin();
        Shopper me = newShopper();
        long id = placeOrder(me, product("Pods", "100.00", 5, false));
        assertThat(ids(me, "open")).containsExactly((int) id);
        change(admin, id, "SHIPPED", 0);
        assertThat(ids(me, "open")).containsExactly((int) id);
        change(admin, id, "DELIVERED", 1);
        assertThat(ids(me, "open")).isEmpty();
        assertThat(ids(me, "delivered")).containsExactly((int) id);
    }

    private List<Integer> ids(Shopper shopper, String tab) {
        return JsonPath.read(body(mvc.get().uri("/api/orders?tab=" + tab).cookie(shopper.session()).exchange()),
                "$.items[*].id");
    }
}
