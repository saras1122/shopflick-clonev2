package com.shopflick.order;

import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.io.UnsupportedEncodingException;
import java.sql.Timestamp;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Shared steps for the order tests: shoppers, cart lines and checkout requests. */
abstract class OrderTestSupport extends IntegrationTest {

    static final String SHIPPING = """
            {"fullName":"Asha Rao","email":"asha@example.com","mobile":"0987654321",
             "address":"12 MG Road","pincode":"110001","city":"Delhi"}""";

    record Shopper(long id, Cookie session) {
    }

    Shopper newShopper() {
        User user = createUser(Role.GENERAL);
        return new Shopper(user.getId(), sessionFor(user));
    }

    void inCart(Shopper shopper, long productId, int quantity) {
        Timestamp now = Timestamp.from(clock.instant());
        jdbc.update("INSERT INTO cart_items (user_id, product_id, quantity, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                shopper.id(), productId, quantity, now, now);
    }

    MvcTestResult checkout(Shopper shopper) {
        return checkout(shopper, "{\"shipping\":" + SHIPPING + "}");
    }

    MvcTestResult checkout(Shopper shopper, String body) {
        return mvc.post().uri("/api/orders").with(xsrf()).cookie(shopper.session())
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    /** Puts one unit of {@code productId} in the cart and checks out; returns the new order id. */
    long placeOrder(Shopper shopper, long productId) {
        inCart(shopper, productId, 1);
        MvcTestResult result = checkout(shopper);
        if (result.getResponse().getStatus() != 201) {
            throw new IllegalStateException("checkout failed: " + body(result));
        }
        return ((Number) com.jayway.jsonpath.JsonPath.read(body(result), "$.id")).longValue();
    }

    /** O6 "Buy again" with the session and the CSRF header. */
    MvcTestResult buyAgain(Shopper shopper, long orderId) {
        return mvc.post().uri("/api/orders/{id}/buy-again", orderId).with(xsrf()).cookie(shopper.session()).exchange();
    }

    /** The quantity of {@code productId} in the shopper's cart, or null when it is not there. */
    Integer cartQuantity(Shopper shopper, long productId) {
        return jdbc.query("SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?",
                rs -> rs.next() ? rs.getInt(1) : null, shopper.id(), productId);
    }

    int stock(long productId) {
        return jdbc.queryForObject("SELECT stock FROM products WHERE id = ?", Integer.class, productId);
    }

    long count(String table) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM " + table, Long.class);
    }

    void setStatus(long orderId, OrderStatus status) {
        jdbc.update("UPDATE orders SET status = ? WHERE id = ?", status.name(), orderId);
    }

    static String body(MvcTestResult result) {
        try {
            return result.getResponse().getContentAsString();
        } catch (UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }
}
