package com.shopflick.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** Deny-by-default, CSRF and headers: TC-F0-05, TC-F0-06 (F0-AC7). */
class SecurityIntegrationTest extends IntegrationTest {

    private static final String BODY = "{\"name\":\"ok\",\"quantity\":1}";

    @Test
    void unlistedEndpointIsUnauthorizedForGuests() { // TC-F0-05
        assertThat(mvc.get().uri("/api/orders"))
                .hasStatus(401)
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("UNAUTHENTICATED"))
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo(401))
                .hasPathSatisfying("$.instance", v -> v.assertThat().isEqualTo("/api/orders"));
    }

    @Test
    void adminRoutesNeedTheAdminRole() {
        assertThat(mvc.get().uri("/api/admin/users").with(user("shopper").roles("GENERAL")))
                .hasStatus(403)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("FORBIDDEN"));
        // An admin passes the security layer; this path has no handler, so the answer is 404.
        assertThat(mvc.get().uri("/api/admin/no-such-page").with(user("boss").roles("ADMIN")))
                .hasStatus(404);
    }

    @Test
    void unsafeRequestWithoutCsrfTokenIsForbidden() { // TC-F0-06
        assertThat(mvc.post().uri("/api/test-probe").with(user("shopper"))
                .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .hasStatus(403)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("FORBIDDEN"))
                .hasPathSatisfying("$.detail", v -> v.assertThat().asString().contains("security token"));
    }

    @Test
    void onlyACsrfRefusalCarriesTheRetryHeader() { // #33: the client retries only these
        assertThat(mvc.post().uri("/api/test-probe").with(user("shopper"))
                .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .hasStatus(403).hasHeader(SecurityConfig.CSRF_REJECTED_HEADER, "true");
        assertThat(mvc.get().uri("/api/admin/users").with(user("shopper").roles("GENERAL")))
                .hasStatus(403).doesNotContainHeader(SecurityConfig.CSRF_REJECTED_HEADER);
    }

    @Test
    void signedInRequestsStillNeedTheCsrfToken() { // TC-F0-06b (#15): a real session cookie, not user()
        Cookie session = shopper();
        assertThat(mvc.post().uri("/api/test-probe").cookie(session)
                .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .hasStatus(403)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("FORBIDDEN"))
                .hasPathSatisfying("$.detail", v -> v.assertThat().asString().contains("security token"));

        Cookie token = mvc.get().uri("/api/auth/csrf").exchange().getResponse()
                .getCookie(SecurityConfig.CSRF_COOKIE);
        assertThat(mvc.post().uri("/api/test-probe").cookie(session, token)
                .header("X-XSRF-TOKEN", "forged")
                .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .hasStatus(403);
        assertThat(mvc.post().uri("/api/test-probe").cookie(session, token)
                .header("X-XSRF-TOKEN", token.getValue())
                .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .hasStatusOk();
    }

    @Test
    void csrfEndpointIssuesAReadableLaxCookie() {
        MvcTestResult result = mvc.get().uri("/api/auth/csrf").exchange();
        assertThat(result).hasStatus(204).cookies().containsCookie(SecurityConfig.CSRF_COOKIE);
        // Security 7 sets SameSite as a Servlet 6 cookie attribute (Tomcat renders it in Set-Cookie).
        Cookie cookie = result.getResponse().getCookie(SecurityConfig.CSRF_COOKIE);
        assertThat(cookie.getAttribute("SameSite")).isEqualTo("Lax");
        assertThat(cookie.getPath()).isEqualTo("/");
        assertThat(cookie.isHttpOnly()).isFalse();
        assertThat(cookie.getSecure()).isFalse();
    }

    @Test
    void tokenFromTheCookieUnlocksUnsafeRequests() {
        Cookie token = mvc.get().uri("/api/auth/csrf").exchange().getResponse()
                .getCookie(SecurityConfig.CSRF_COOKIE);
        assertThat(token).isNotNull();

        assertThat(mvc.post().uri("/api/test-probe").with(user("shopper")).cookie(token)
                .header("X-XSRF-TOKEN", token.getValue())
                .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .hasStatusOk();

        assertThat(mvc.post().uri("/api/test-probe").with(user("shopper")).cookie(token)
                .header("X-XSRF-TOKEN", "forged")
                .contentType(MediaType.APPLICATION_JSON).content(BODY))
                .hasStatus(403);
    }

    @Test
    void securityHeadersAreSet() {
        assertThat(mvc.get().uri("/api/auth/csrf"))
                .hasHeader("X-Content-Type-Options", "nosniff")
                .hasHeader("X-Frame-Options", "DENY")
                .hasHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    }

    @Test
    void openApiIsNotServedOutsideDev() { // TC-F0-07 (test profile behaves like prod here)
        assertThat(mvc.get().uri("/v3/api-docs")).hasStatus(404);
        assertThat(mvc.get().uri("/h2-console")).hasStatus(401);
    }
}
