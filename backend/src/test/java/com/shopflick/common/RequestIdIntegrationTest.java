package com.shopflick.common;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** TC-F0-03 (F0-AC9). */
@ExtendWith(OutputCaptureExtension.class)
class RequestIdIntegrationTest extends IntegrationTest {

    @Test
    void incomingIdIsEchoedAndLogged(CapturedOutput output) {
        assertThat(mvc.get().uri("/api/auth/csrf").header(RequestIdFilter.HEADER, "abc-123"))
                .hasStatus(204)
                .hasHeader(RequestIdFilter.HEADER, "abc-123");
        // The request's own log line carries the id. Plain ("[abc-123]") or JSON ("requestId":"abc-123") depending
        // on which profile configured logging first in this JVM, so the check does not depend on the format.
        assertThat(output.getAll().lines().filter(line -> line.contains("GET /api/auth/csrf 204")))
                .isNotEmpty()
                .allMatch(line -> line.contains("[abc-123]") || line.contains("\"requestId\":\"abc-123\""));
    }

    @Test
    void missingIdIsGenerated() {
        MvcTestResult result = mvc.get().uri("/api/auth/csrf").exchange();
        assertThat(result.getResponse().getHeader(RequestIdFilter.HEADER)).matches("[0-9a-f]{16}");
    }

    @Test
    void unsafeIdIsReplaced() {
        MvcTestResult result = mvc.get().uri("/api/auth/csrf")
                .header(RequestIdFilter.HEADER, "bad id\r\nInjected: yes").exchange();
        assertThat(result.getResponse().getHeader(RequestIdFilter.HEADER)).matches("[0-9a-f]{16}");
    }

    @Test
    void securityErrorsCarryTheSameId() {
        MvcTestResult result = mvc.get().uri("/api/orders").header(RequestIdFilter.HEADER, "sec-42").exchange();
        assertThat(result).hasStatus(401).hasHeader(RequestIdFilter.HEADER, "sec-42");
        assertThat(result).bodyJson().hasPathSatisfying("$.requestId", v -> v.assertThat().isEqualTo("sec-42"));
    }
}
