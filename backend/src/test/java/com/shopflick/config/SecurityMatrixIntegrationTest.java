package com.shopflick.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * TC-SEC-01, -04, -05, -07, -08 (Principles 3.1, 3.5, 3.6, ADR-0002, P-76). Routes come from the application's own
 * handler mappings, and {@link #ROUTES} must list them exactly, so a new endpoint fails here until it is classified.
 */
@ExtendWith(OutputCaptureExtension.class)
class SecurityMatrixIntegrationTest extends IntegrationTest {

    /** Every route, as "METHOD path" with path variables set to 1. */
    static final Set<String> ROUTES = Set.of(
            "GET /api/auth/csrf", "POST /api/auth/register", "POST /api/auth/login", "POST /api/auth/logout",
            "GET /api/auth/me", "POST /api/auth/password-reset/request", "POST /api/auth/password-reset/confirm",
            "GET /api/categories", "GET /api/products", "GET /api/products/1", "GET /api/products/1/recommendations",
            "GET /api/images/1",
            "GET /api/cart", "POST /api/cart/items", "PATCH /api/cart/items/1", "DELETE /api/cart/items/1",
            "GET /api/wishlist", "GET /api/wishlist/ids", "PUT /api/wishlist/items/1", "DELETE /api/wishlist/items/1",
            "POST /api/wishlist/items/1/move-to-cart",
            "GET /api/checkout/preview", "POST /api/orders", "GET /api/orders", "GET /api/orders/1",
            "POST /api/orders/1/cancel",
            "GET /api/admin/users", "PATCH /api/admin/users/1/role",
            "GET /api/admin/products", "GET /api/admin/products/1", "POST /api/admin/products",
            "PUT /api/admin/products/1", "POST /api/admin/products/1/archive", "POST /api/admin/products/1/unarchive",
            "POST /api/admin/images",
            "GET /api/admin/orders", "GET /api/admin/orders/1", "PATCH /api/admin/orders/1/status",
            "GET /api/admin/analytics/sales", "GET /api/admin/analytics/cities",
            "GET /api/admin/analytics/categories", "GET /api/admin/analytics/revenue");

    /** Reachable without a session (A1–A4, A6–A7, catalogue reads). A5 is public too but answers guests 401. */
    static final Set<String> PUBLIC = Set.of(
            "GET /api/auth/csrf", "POST /api/auth/register", "POST /api/auth/login", "POST /api/auth/logout",
            "POST /api/auth/password-reset/request", "POST /api/auth/password-reset/confirm",
            "GET /api/categories", "GET /api/products", "GET /api/products/1", "GET /api/products/1/recommendations",
            "GET /api/images/1");

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    record Route(HttpMethod method, String path) {
        @Override
        public String toString() {
            return method + " " + path;
        }

        boolean admin() {
            return path.startsWith("/api/admin/");
        }

        boolean unsafe() {
            return !method.equals(HttpMethod.GET);
        }
    }

    private List<Route> routes() {
        return mappings.getHandlerMethods().keySet().stream()
                .flatMap(SecurityMatrixIntegrationTest::routes)
                .filter(route -> route.path().startsWith("/api/") && !route.path().startsWith("/api/test-probe"))
                .distinct()
                .toList();
    }

    private static Stream<Route> routes(RequestMappingInfo info) {
        return info.getPatternValues().stream().flatMap(pattern -> info.getMethodsCondition().getMethods().stream()
                .map(method -> new Route(HttpMethod.valueOf(method.name()), pattern.replaceAll("\\{[^}]+}", "1"))));
    }

    private MvcTestResult call(Route route, Cookie session, boolean withCsrf) {
        var request = mvc.method(route.method()).uri(route.path());
        if (withCsrf) {
            request = request.with(xsrf());
        }
        return session == null ? request.exchange() : request.cookie(session).exchange();
    }

    @Test
    void everyRouteIsClassified() { // TC-SEC-01: an unclassified route fails
        assertThat(routes()).extracting(Route::toString).containsExactlyInAnyOrderElementsOf(ROUTES);
    }

    @Test
    void everyRouteGivesTheExpectedStatusToGuestsShoppersAndAdmins() { // TC-SEC-01
        Cookie shopper = shopper();
        Cookie admin = admin();
        SoftAssertions soft = new SoftAssertions();
        for (Route route : routes()) {
            int guest = call(route, null, true).getResponse().getStatus();
            if (PUBLIC.contains(route.toString())) {
                soft.assertThat(guest).as("guest " + route).isNotIn(401, 403);
            } else {
                soft.assertThat(guest).as("guest " + route).isEqualTo(401);
            }
            int asShopper = call(route, shopper, true).getResponse().getStatus();
            if (route.admin()) {
                soft.assertThat(asShopper).as("shopper " + route).isEqualTo(403);
            } else {
                soft.assertThat(asShopper).as("shopper " + route).isNotIn(401, 403);
            }
            soft.assertThat(call(route, admin, true).getResponse().getStatus()).as("admin " + route).isNotIn(401, 403);
        }
        soft.assertAll();
    }

    @Test
    void everyStateChangingRouteNeedsTheCsrfToken() { // TC-SEC-04
        Cookie admin = admin();
        SoftAssertions soft = new SoftAssertions();
        List<Route> unsafe = routes().stream().filter(Route::unsafe).toList();
        assertThat(unsafe).hasSizeGreaterThan(15);
        for (Route route : unsafe) {
            soft.assertThat(call(route, admin, false).getResponse().getStatus()).as("no token " + route).isEqualTo(403);
            soft.assertThat(call(route, null, false).getResponse().getStatus()).as("guest, no token " + route)
                    .isEqualTo(403);
        }
        soft.assertAll();
    }

    @Test
    void clientsCannotSetOwnersStatusesPricesOrStock() { // TC-SEC-05, TC-SEC-08
        User me = createUser(Role.GENERAL);
        User other = createUser(Role.GENERAL);
        Cookie session = sessionFor(me);
        long pods = product("Pods", "1299.00", 5, false);

        assertThat(mvc.post().uri("/api/cart/items").with(xsrf()).cookie(session).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":%d,\"userId\":%d,\"quantity\":5,\"stock\":0,\"unitPrice\":1}"
                        .formatted(pods, other.getId())))
                .hasStatus(201).bodyJson().extractingPath("$.items[0].quantity").isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT user_id FROM cart_items", Long.class)).isEqualTo(me.getId());

        assertThat(mvc.post().uri("/api/orders").with(xsrf()).cookie(session).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"shipping":{"fullName":"Asha Rao","email":"asha@example.com","mobile":"0987654321",
                          "address":"12 MG Road","pincode":"110001","city":"Delhi"},
                         "status":"DELIVERED","userId":%d,"total":1,"subtotal":1,"id":999}
                        """.formatted(other.getId())))
                .hasStatus(201).bodyJson().extractingPath("$.status").isEqualTo("PENDING");
        assertThat(jdbc.queryForMap("SELECT user_id, subtotal FROM orders"))
                .containsEntry("USER_ID", me.getId()).containsEntry("SUBTOTAL", new java.math.BigDecimal("1299.00"));
        assertThat(jdbc.queryForObject("SELECT stock FROM products WHERE id = ?", Integer.class, pods)).isEqualTo(4);

        // v1's /updateCoun let any client set stock; no such route exists, and only admin routes mention stock.
        assertThat(mvc.post().uri("/api/updateCoun").with(xsrf()).cookie(session)).hasStatus(404);
        assertThat(routes()).filteredOn(route -> !route.admin())
                .extracting(Route::path).noneMatch(path -> path.toLowerCase().contains("stock")
                        || path.toLowerCase().contains("count"));
    }

    @Test
    void passwordsTokensAndResetLinksStayOutOfTheLogs(CapturedOutput output) throws Exception { // TC-SEC-07
        String password = "Very-Secret-Pass9";
        assertThat(mvc.post().uri("/api/auth/register").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Log Check\",\"email\":\"logs@example.com\",\"password\":\"%s\",\"confirmPassword\":\"%s\"}"
                        .formatted(password, password))).hasStatus(201);
        MvcTestResult login = mvc.post().uri("/api/auth/login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"logs@example.com\",\"password\":\"%s\"}".formatted(password)).exchange();
        assertThat(login).hasStatusOk();
        String jwt = login.getResponse().getCookie("SHOPFLICK_SESSION").getValue();
        mvc.post().uri("/api/auth/login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"logs@example.com\",\"password\":\"Wrong-%s\"}".formatted(password)).exchange();
        assertThat(mvc.post().uri("/api/auth/password-reset/request").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"logs@example.com\"}")).hasStatus(202);

        String logs = output.getAll();
        assertThat(logs).doesNotContain(password).doesNotContain(jwt);
        Matcher token = Pattern.compile("reset-password\\?token=([A-Za-z0-9_-]+)").matcher(logs);
        assertThat(token.find()).as("the reset link is in the MAIL log").isTrue();
        String raw = token.group(1);
        int at = logs.indexOf(raw);
        while (at >= 0) {
            String before = logs.substring(Math.max(0, at - 600), at);
            assertThat(before).as("a reset token outside the MAIL log entry").contains("Mail (not sent, logged)");
            at = logs.indexOf(raw, at + 1);
        }
    }
}
