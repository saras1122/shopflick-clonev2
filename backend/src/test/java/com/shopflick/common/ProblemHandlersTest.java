package com.shopflick.common;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.servlet.RequestDispatcher;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ProblemDetail;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

/** Branches that a request through the filter chain cannot reach. */
class ProblemHandlersTest {

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void accessDeniedForAnonymousIsUnauthenticated() {
        var handler = new GlobalExceptionHandler();
        assertThat(handler.handleAccessDenied(new MockHttpServletRequest()).getBody().getProperties())
                .containsEntry("code", "UNAUTHENTICATED");

        SecurityContextHolder.getContext().setAuthentication(new AnonymousAuthenticationToken(
                "key", "anonymous", AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS")));
        assertThat(handler.handleAccessDenied(new MockHttpServletRequest()).getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void errorControllerRendersContainerErrorsAsProblems() {
        var request = new MockHttpServletRequest("GET", "/error");
        request.setAttribute(RequestDispatcher.ERROR_STATUS_CODE, 400);
        request.setAttribute(RequestDispatcher.ERROR_REQUEST_URI, "/api/bad");
        request.setAttribute(RequestIdFilter.ATTRIBUTE, "rid-9");

        ProblemDetail body = new ProblemErrorController().error(request).getBody();
        assertThat(body.getStatus()).isEqualTo(400);
        assertThat(body.getInstance()).hasToString("/api/bad");
        assertThat(body.getProperties()).containsEntry("code", "VALIDATION_FAILED").containsEntry("requestId", "rid-9");
    }

    @Test
    void errorControllerDefaultsTo500WithoutDetails() {
        ProblemDetail body = new ProblemErrorController().error(new MockHttpServletRequest("GET", "/error")).getBody();
        assertThat(body.getStatus()).isEqualTo(500);
        assertThat(body.getDetail()).isEqualTo("Something went wrong. Please try again.");
        assertThat(body.getProperties()).containsEntry("code", "INTERNAL_ERROR");
    }
}
