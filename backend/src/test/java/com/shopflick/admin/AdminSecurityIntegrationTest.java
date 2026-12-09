package com.shopflick.admin;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.stream.Stream;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * F7-AC1: TC-ADM-U-01, TC-ADM-P-01, TC-IMG-06, TC-ADM-O-01, TC-ANL-01. The routes come from the application's own
 * mappings, so an admin endpoint added later is covered without touching this test.
 */
class AdminSecurityIntegrationTest extends IntegrationTest {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private RequestMappingHandlerMapping mappings;

    record Route(HttpMethod method, String path) {
        @Override
        public String toString() {
            return method + " " + path;
        }
    }

    private List<Route> adminRoutes() {
        return mappings.getHandlerMethods().keySet().stream()
                .flatMap(AdminSecurityIntegrationTest::routes)
                .filter(route -> route.path().startsWith("/api/admin/"))
                .distinct()
                .toList();
    }

    private static Stream<Route> routes(RequestMappingInfo info) {
        return info.getPatternValues().stream().flatMap(pattern -> info.getMethodsCondition().getMethods().stream()
                .map(method -> new Route(HttpMethod.valueOf(method.name()), pattern.replaceAll("\\{[^}]+}", "1"))));
    }

    @Test
    void everyAdminRouteRejectsGuestsAndShoppers() {
        List<Route> routes = adminRoutes();
        assertThat(routes).extracting(Route::toString).contains(
                "GET /api/admin/users", "PATCH /api/admin/users/1/role",
                "GET /api/admin/products", "GET /api/admin/products/1", "POST /api/admin/products",
                "PUT /api/admin/products/1", "POST /api/admin/products/1/archive",
                "POST /api/admin/products/1/unarchive", "POST /api/admin/images",
                "GET /api/admin/orders", "GET /api/admin/orders/1", "PATCH /api/admin/orders/1/status",
                "GET /api/admin/analytics/sales", "GET /api/admin/analytics/cities",
                "GET /api/admin/analytics/categories", "GET /api/admin/analytics/revenue");

        Cookie shopper = shopper();
        SoftAssertions soft = new SoftAssertions();
        for (Route route : routes) {
            MvcTestResult guest = mvc.method(route.method()).uri(route.path()).with(xsrf()).exchange();
            soft.assertThat(guest.getResponse().getStatus()).as("guest " + route).isEqualTo(401);
            MvcTestResult asShopper = mvc.method(route.method()).uri(route.path()).with(xsrf()).cookie(shopper)
                    .exchange();
            soft.assertThat(asShopper.getResponse().getStatus()).as("shopper " + route).isEqualTo(403);
        }
        soft.assertAll();
    }

    @Test
    void adminsGetIn() {
        assertThat(mvc.get().uri("/api/admin/users").cookie(admin())).hasStatusOk();
        assertThat(mvc.get().uri("/api/admin/products").cookie(admin())).hasStatusOk();
    }
}
