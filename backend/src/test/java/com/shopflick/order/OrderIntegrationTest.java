package com.shopflick.order;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.MediaType;

/** O1–O5 (F5, F6): TC-ORD-01…12 and TC-ORD-18…23. */
class OrderIntegrationTest extends OrderTestSupport {

    private LocalDate todayInIndia() {
        return LocalDate.ofInstant(clock.instant(), ZoneId.of("Asia/Kolkata"));
    }

    @Test
    void previewPricesTheCartOnTheServer() { // TC-ORD-01
        Shopper me = newShopper();
        inCart(me, product("Pods", "1299.00", 5, false), 2);
        inCart(me, product("Cable", "199.50", 9, false), 1);
        assertThat(mvc.get().uri("/api/checkout/preview").cookie(me.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.itemCount", v -> v.assertThat().isEqualTo(3))
                .hasPathSatisfying("$.subtotal", v -> v.assertThat().isEqualTo(2797.5))
                .hasPathSatisfying("$.fee", v -> v.assertThat().isEqualTo(100.0))
                .hasPathSatisfying("$.feeLabel", v -> v.assertThat().isEqualTo("Tax"))
                .hasPathSatisfying("$.total", v -> v.assertThat().isEqualTo(2897.5))
                .hasPathSatisfying("$.estimatedDelivery", v -> v.assertThat().isEqualTo(todayInIndia().plusDays(5).toString()))
                .hasPathSatisfying("$.storeContact.email", v -> v.assertThat().isEqualTo("info@yourdomain.com"))
                .hasPathSatisfying("$.storeContact.phones.length()", v -> v.assertThat().isEqualTo(2));
    }

    @Test
    void placingAnOrderSnapshotsItAndStartsPending() { // TC-ORD-02, TC-ORD-06
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        inCart(me, pods, 2);
        var result = checkout(me);
        assertThat(result).hasStatus(201).bodyJson()
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo("PENDING"))
                .hasPathSatisfying("$.number", v -> v.assertThat().asString().matches("^SF-\\d{4}-\\d{6}$"))
                .hasPathSatisfying("$.items[0].name", v -> v.assertThat().isEqualTo("Pods"))
                .hasPathSatisfying("$.items[0].category", v -> v.assertThat().isEqualTo("airpodes"))
                .hasPathSatisfying("$.items[0].quantity", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.itemCount", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.subtotal", v -> v.assertThat().isEqualTo(2598.0))
                .hasPathSatisfying("$.total", v -> v.assertThat().isEqualTo(2698.0))
                .hasPathSatisfying("$.cancellable", v -> v.assertThat().isEqualTo(true))
                .hasPathSatisfying("$.history[0].to", v -> v.assertThat().isEqualTo("PENDING"))
                .hasPathSatisfying("$.history[0].by", v -> v.assertThat().isEqualTo("SHOPPER"));
        long id = ((Number) com.jayway.jsonpath.JsonPath.read(body(result), "$.id")).longValue();
        assertThat(result.getResponse().getHeader("Location")).isEqualTo("/api/orders/" + id);
        assertThat(body(result)).contains("\"unitPrice\":1299.00", "\"lineTotal\":2598.00", "\"fee\":100.00");
        assertThat(stock(pods)).isEqualTo(3);
        assertThat(count("cart_items")).isZero();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
        "mobile   | 987654321",
        "mobile   | 98765abcde",
        "pincode  | 012345",
        "pincode  | 11000",
        "email    | not-an-email",
        "fullName | '   '",
        "city     | ''",
    })
    void badShippingFieldsAreNamed(String field, String value) { // TC-ORD-03
        Shopper me = newShopper();
        inCart(me, product("Pods", "1299.00", 5, false), 1);
        String body = "{\"shipping\":" + SHIPPING.replaceFirst("\"" + field + "\":\"[^\"]*\"",
                "\"" + field + "\":\"" + value + "\"") + "}";
        assertThat(checkout(me, body)).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("shipping." + field));
        assertThat(count("orders")).isZero();
    }

    @Test
    void anOverlongAddressAndAMissingShippingAreRefused() { // TC-ORD-03
        Shopper me = newShopper();
        inCart(me, product("Pods", "1299.00", 5, false), 1);
        String longAddress = "{\"shipping\":" + SHIPPING.replace("12 MG Road", "x".repeat(501)) + "}";
        assertThat(checkout(me, longAddress)).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("shipping.address"));
        assertThat(checkout(me, "{}")).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("shipping"));
    }

    @Test
    void mobileAndPincodeAreStoredAsExactStrings() { // TC-ORD-04
        Shopper me = newShopper();
        placeOrder(me, product("Pods", "1299.00", 5, false));
        Map<String, Object> row = jdbc.queryForMap("SELECT ship_mobile, ship_pincode, ship_full_name FROM orders");
        assertThat(row).containsEntry("SHIP_MOBILE", "0987654321").containsEntry("SHIP_PINCODE", "110001")
                .containsEntry("SHIP_FULL_NAME", "Asha Rao");
    }

    @Test
    void onlyTheBuyersCartIsEmptied() { // TC-ORD-05
        Shopper me = newShopper();
        Shopper other = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        inCart(other, pods, 1);
        placeOrder(me, pods);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM cart_items WHERE user_id = ?", Long.class, other.id()))
                .isEqualTo(1);
    }

    @Test
    void theLastUnitCanBeBought() { // TC-ORD-07
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 1, false);
        placeOrder(me, pods);
        assertThat(stock(pods)).isZero();
    }

    @Test
    void anyShortLineRefusesTheWholeOrder() { // TC-ORD-08
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        long cable = product("Cable", "199.00", 1, false);
        long watch = product("Watch", "2999.00", 2, false);
        inCart(me, pods, 2);
        inCart(me, cable, 3);
        inCart(me, watch, 4);
        assertThat(checkout(me)).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("INSUFFICIENT_STOCK"))
                .hasPathSatisfying("$.lines.length()", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.lines[0].name", v -> v.assertThat().isEqualTo("Cable"))
                .hasPathSatisfying("$.lines[0].requested", v -> v.assertThat().isEqualTo(3))
                .hasPathSatisfying("$.lines[0].available", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.lines[1].name", v -> v.assertThat().isEqualTo("Watch"));
        assertThat(List.of(stock(pods), stock(cable), stock(watch))).containsExactly(5, 1, 2);
        assertThat(count("orders")).isZero();
        assertThat(count("cart_items")).isEqualTo(3);
    }

    @Test
    void anEmptyCartIsAConflict() { // TC-ORD-09
        assertThat(checkout(newShopper())).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("CART_EMPTY"));
        assertThat(count("orders")).isZero();
    }

    @Test
    void anArchivedProductBlocksCheckout() { // TC-ORD-10
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        inCart(me, pods, 1);
        jdbc.update("UPDATE products SET archived = TRUE WHERE id = ?", pods);
        assertThat(checkout(me)).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("PRODUCT_UNAVAILABLE"))
                .hasPathSatisfying("$.productId", v -> v.assertThat().isEqualTo((int) pods));
        assertThat(stock(pods)).isEqualTo(5);
    }

    @Test
    void theBodyCannotChooseTheUserPricesOrStatus() { // TC-ORD-11
        Shopper me = newShopper();
        Shopper victim = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        inCart(me, pods, 1);
        String forged = "{\"userId\":" + victim.id() + ",\"status\":\"DELIVERED\",\"total\":1,"
                + "\"items\":[{\"productId\":" + pods + ",\"unitPrice\":1}],\"shipping\":" + SHIPPING + "}";
        assertThat(checkout(me, forged)).hasStatus(201).bodyJson()
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo("PENDING"))
                .hasPathSatisfying("$.total", v -> v.assertThat().isEqualTo(1399.0));
        assertThat(jdbc.queryForObject("SELECT user_id FROM orders", Long.class)).isEqualTo(me.id());
    }

    @Test
    void guestsAreUnauthenticatedEverywhere() { // TC-ORD-12
        assertThat(mvc.get().uri("/api/checkout/preview")).hasStatus(401);
        assertThat(mvc.post().uri("/api/orders").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"shipping\":" + SHIPPING + "}")).hasStatus(401);
        assertThat(mvc.get().uri("/api/orders")).hasStatus(401);
        assertThat(mvc.get().uri("/api/orders/1")).hasStatus(401);
        assertThat(mvc.post().uri("/api/orders/1/cancel").with(xsrf())).hasStatus(401);
    }

    @Test
    void checkoutNeedsTheCsrfToken() {
        Shopper me = newShopper();
        inCart(me, product("Pods", "1299.00", 5, false), 1);
        assertThat(mvc.post().uri("/api/orders").cookie(me.session()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"shipping\":" + SHIPPING + "}")).hasStatus(403);
        assertThat(count("orders")).isZero();
    }

    @Test
    void tabsFilterAndListNewestFirstTenAtATime() { // TC-ORD-18
        Shopper me = newShopper();
        long pods = product("Pods", "100.00", 50, false);
        long[] ids = new long[13];
        for (int i = 0; i < ids.length; i++) {
            ids[i] = placeOrder(me, pods);
            clock.advance(Duration.ofMinutes(1));
        }
        setStatus(ids[0], OrderStatus.DELIVERED);
        setStatus(ids[1], OrderStatus.CANCELLED);
        setStatus(ids[2], OrderStatus.SHIPPED);
        setStatus(ids[3], OrderStatus.IN_TRANSIT);
        placeOrder(newShopper(), pods); // someone else's order never shows

        assertThat(mvc.get().uri("/api/orders").cookie(me.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(11))
                .hasPathSatisfying("$.size", v -> v.assertThat().isEqualTo(10))
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(10))
                .hasPathSatisfying("$.items[0].id", v -> v.assertThat().isEqualTo((int) ids[12]))
                .hasPathSatisfying("$.items[9].id", v -> v.assertThat().isEqualTo((int) ids[3]))
                .hasPathSatisfying("$.items[0].previewItems[0].name", v -> v.assertThat().isEqualTo("Pods"));
        assertThat(mvc.get().uri("/api/orders?tab=open&page=1").cookie(me.session())).bodyJson()
                .hasPathSatisfying("$.items[0].id", v -> v.assertThat().isEqualTo((int) ids[2]));
        assertThat(mvc.get().uri("/api/orders?tab=delivered").cookie(me.session())).bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.items[0].status", v -> v.assertThat().isEqualTo("DELIVERED"));
        assertThat(mvc.get().uri("/api/orders?tab=cancelled").cookie(me.session())).bodyJson()
                .hasPathSatisfying("$.items[0].id", v -> v.assertThat().isEqualTo((int) ids[1]));
    }

    @Test
    void listParametersAreValidated() { // TC-ORD-18
        Shopper me = newShopper();
        assertThat(mvc.get().uri("/api/orders?tab=shipped").cookie(me.session())).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("tab"));
        assertThat(mvc.get().uri("/api/orders?size=0").cookie(me.session())).hasStatus(400);
        assertThat(mvc.get().uri("/api/orders?page=-1").cookie(me.session())).hasStatus(400);
    }

    @Test
    void ordersPreviewTheirFirstTwoItems() { // TC-ORD-18 (F6-AC3)
        Shopper me = newShopper();
        inCart(me, product("A", "10.00", 5, false), 1);
        inCart(me, product("B", "20.00", 5, false), 2);
        inCart(me, product("C", "30.00", 5, false), 3);
        checkout(me);
        assertThat(mvc.get().uri("/api/orders").cookie(me.session())).bodyJson()
                .hasPathSatisfying("$.items[0].previewItems.length()", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.items[0].itemCount", v -> v.assertThat().isEqualTo(6));
    }

    @Test
    void ownOrdersHaveDetailsOthersAreNotFound() { // TC-ORD-19
        Shopper me = newShopper();
        long id = placeOrder(me, product("Pods", "1299.00", 5, false));
        assertThat(mvc.get().uri("/api/orders/{id}", id).cookie(me.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.shipping.city", v -> v.assertThat().isEqualTo("Delhi"))
                .hasPathSatisfying("$.feeLabel", v -> v.assertThat().isEqualTo("Tax"))
                .hasPathSatisfying("$.history.length()", v -> v.assertThat().isEqualTo(1));
        assertThat(mvc.get().uri("/api/orders/{id}", id).cookie(newShopper().session())).hasStatus(404);
        assertThat(mvc.get().uri("/api/orders/{id}", id + 99).cookie(me.session())).hasStatus(404);
    }

    @Test
    void laterPriceChangesDoNotTouchPlacedOrders() { // TC-ORD-20
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        long id = placeOrder(me, pods);
        jdbc.update("UPDATE products SET selling_price = 9.00, mrp = 9.00, name = 'Renamed' WHERE id = ?", pods);
        assertThat(mvc.get().uri("/api/orders/{id}", id).cookie(me.session())).bodyJson()
                .hasPathSatisfying("$.items[0].name", v -> v.assertThat().isEqualTo("Pods"))
                .hasPathSatisfying("$.items[0].unitPrice", v -> v.assertThat().isEqualTo(1299.0))
                .hasPathSatisfying("$.total", v -> v.assertThat().isEqualTo(1399.0));
    }

    @Test
    void cancellingAPendingOrderRestoresStock() { // TC-ORD-21
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        inCart(me, pods, 3);
        long id = ((Number) com.jayway.jsonpath.JsonPath.read(body(checkout(me)), "$.id")).longValue();
        assertThat(stock(pods)).isEqualTo(2);
        assertThat(mvc.post().uri("/api/orders/{id}/cancel", id).with(xsrf()).cookie(me.session()))
                .hasStatusOk().bodyJson()
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo("CANCELLED"))
                .hasPathSatisfying("$.cancellable", v -> v.assertThat().isEqualTo(false))
                .hasPathSatisfying("$.history[1].from", v -> v.assertThat().isEqualTo("PENDING"))
                .hasPathSatisfying("$.history[1].to", v -> v.assertThat().isEqualTo("CANCELLED"))
                .hasPathSatisfying("$.history[1].by", v -> v.assertThat().isEqualTo("SHOPPER"));
        assertThat(stock(pods)).isEqualTo(5);
        assertThat(jdbc.queryForObject("SELECT actor_user_id FROM order_status_history WHERE to_status = 'CANCELLED'",
                Long.class)).isEqualTo(me.id());
    }

    @ParameterizedTest
    @CsvSource({"SHIPPED", "IN_TRANSIT", "DELIVERED", "CANCELLED"})
    void onlyPendingOrdersCanBeCancelled(OrderStatus status) { // TC-ORD-22
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        long id = placeOrder(me, pods);
        setStatus(id, status);
        assertThat(mvc.post().uri("/api/orders/{id}/cancel", id).with(xsrf()).cookie(me.session()))
                .hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("ORDER_NOT_CANCELLABLE"));
        assertThat(stock(pods)).isEqualTo(4);
    }

    @Test
    void someoneElsesOrderCannotBeCancelled() { // TC-ORD-23
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        long id = placeOrder(me, pods);
        assertThat(mvc.post().uri("/api/orders/{id}/cancel", id).with(xsrf()).cookie(newShopper().session()))
                .hasStatus(404);
        assertThat(jdbc.queryForObject("SELECT status FROM orders WHERE id = ?", String.class, id)).isEqualTo("PENDING");
        assertThat(stock(pods)).isEqualTo(4);
    }
}
