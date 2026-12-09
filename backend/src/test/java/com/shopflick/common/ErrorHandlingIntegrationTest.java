package com.shopflick.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

import com.shopflick.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** The error contract (F0-AC4, ARCHITECTURE §3.6): TC-F0-01, TC-F0-02 and the code mapping. */
class ErrorHandlingIntegrationTest extends IntegrationTest {

    private static final String PROBE = "/api/test-probe";

    @Test
    void unknownApiRouteIsNotFoundProblem() { // TC-F0-01
        assertThat(mvc.get().uri("/api/does-not-exist").with(user("shopper")).header(RequestIdFilter.HEADER, "rid-1"))
                .hasStatus(404)
                .hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .hasPathSatisfying("$.type", v -> v.assertThat().isEqualTo("about:blank"))
                .hasPathSatisfying("$.title", v -> v.assertThat().isEqualTo("Not Found"))
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo(404))
                .hasPathSatisfying("$.detail", v -> v.assertThat().isNotNull())
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("NOT_FOUND"))
                .hasPathSatisfying("$.requestId", v -> v.assertThat().isEqualTo("rid-1"))
                .hasPathSatisfying("$.instance", v -> v.assertThat().isEqualTo("/api/does-not-exist"));
    }

    @Test
    void malformedJsonIsValidationFailedWithoutInternals() { // TC-F0-02
        var result = mvc.post().uri(PROBE).with(user("shopper")).with(xsrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\": ");
        assertThat(result).hasStatus(400).hasContentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(result).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .doesNotHavePath("$.trace")
                .doesNotHavePath("$.exception");
        assertThat(result).bodyText().doesNotContain("tools.jackson").doesNotContain("Exception");
    }

    @Test
    void invalidFieldsAreListedInErrors() {
        assertThat(mvc.post().uri(PROBE).with(user("shopper")).with(xsrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\",\"quantity\":0}"))
                .hasStatus(400)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors.length()", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.errors[?(@.field=='name')].message", v -> v.assertThat().asList().isNotEmpty())
                .hasPathSatisfying("$.errors[?(@.field=='quantity')].message", v -> v.assertThat().asList().isNotEmpty());
    }

    @Test
    void validBodyPasses() {
        assertThat(mvc.post().uri(PROBE).with(user("shopper")).with(xsrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"ok\",\"quantity\":2}"))
                .hasStatusOk()
                .bodyJson().hasPathSatisfying("$.quantity", v -> v.assertThat().isEqualTo(2));
    }

    @Test
    void apiExceptionKeepsCodeAndExtraProperties() {
        assertThat(mvc.get().uri(PROBE + "/insufficient-stock").with(user("shopper")))
                .hasStatus(409)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("INSUFFICIENT_STOCK"))
                .hasPathSatisfying("$.lines[0].available", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.requestId", v -> v.assertThat().isNotNull());
    }

    @Test
    void notFoundHelper() {
        assertThat(mvc.get().uri(PROBE + "/missing").with(user("shopper")))
                .hasStatus(404)
                .bodyJson()
                .hasPathSatisfying("$.detail", v -> v.assertThat().isEqualTo("Order not found"))
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("NOT_FOUND"));
    }

    @Test
    void unexpectedErrorHidesDetails() {
        var result = mvc.get().uri(PROBE + "/boom").with(user("shopper"));
        assertThat(result).hasStatus(500)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("INTERNAL_ERROR"));
        assertThat(result).bodyText().doesNotContain("secret internals").doesNotContain("com.shopflick");
    }

    @Test
    void uniqueKeyRaceMapsToItsCode() {
        assertThat(mvc.get().uri(PROBE + "/duplicate-email").with(user("shopper")))
                .hasStatus(409)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("EMAIL_TAKEN"));
        assertThat(mvc.get().uri(PROBE + "/unknown-constraint").with(user("shopper")))
                .hasStatus(409)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("CONFLICT"));
    }

    @Test
    void optimisticLockIsConcurrentUpdate() {
        assertThat(mvc.get().uri(PROBE + "/stale").with(user("shopper")))
                .hasStatus(409)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("CONCURRENT_UPDATE"));
    }

    @Test
    void badPathVariableAndParameterAreValidationErrors() {
        assertThat(mvc.get().uri(PROBE + "/typed/abc").with(user("shopper")))
                .hasStatus(400)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("id"));
        assertThat(mvc.get().uri(PROBE + "/param?page=0").with(user("shopper")))
                .hasStatus(400)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("page"));
    }

    @Test
    void constraintViolationsAreValidationErrors() {
        assertThat(mvc.get().uri(PROBE + "/constraint").with(user("shopper")))
                .hasStatus(400)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors.length()", v -> v.assertThat().isEqualTo(2));
    }

    @Test
    void frameworkErrorsGetGenericCodes() {
        assertThat(mvc.delete().uri("/api/auth/csrf").with(user("shopper")).with(xsrf()))
                .hasStatus(405)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("METHOD_NOT_ALLOWED"));
        assertThat(mvc.post().uri(PROBE).with(user("shopper")).with(xsrf())
                .contentType(MediaType.TEXT_PLAIN).content("hello"))
                .hasStatus(415)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("UNSUPPORTED_MEDIA_TYPE"));
        assertThat(mvc.get().uri(PROBE + "/too-large").with(user("shopper")))
                .hasStatus(413)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("FILE_TOO_LARGE"));
    }

    @Test
    void securityExceptionsInsideControllers() {
        assertThat(mvc.get().uri(PROBE + "/denied").with(user("shopper")))
                .hasStatus(403)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("FORBIDDEN"));
        assertThat(mvc.get().uri(PROBE + "/bad-credentials").with(user("shopper")))
                .hasStatus(401)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("UNAUTHENTICATED"));
    }
}
