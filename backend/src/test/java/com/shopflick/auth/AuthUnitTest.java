package com.shopflick.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.config.AppProperties;
import com.shopflick.support.MutableClock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Branches that a request cannot reach through HTTP. */
class AuthUnitTest {

    private static AppProperties properties(boolean secure) {
        return new AppProperties(new AppProperties.Auth("x".repeat(32), secure, Duration.ofHours(8)),
                new AppProperties.Admin(null, null), new AppProperties.Images("target/test-images"),
                new AppProperties.Seed(false), ZoneId.of("Asia/Kolkata"), "http://localhost:3000");
    }

    private final UserRepository users = mock(UserRepository.class);
    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-09T10:00:00Z"));
    private final AuthService service = new AuthService(users, new BCryptPasswordEncoder(4),
            new LoginAttemptService(clock), mock(JwtService.class), clock);

    @Test
    void meForAUserDeletedMidRequestIsUnauthenticated() {
        when(users.findById(7L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.me(new SessionUser(7L, "a@example.com", Role.GENERAL)))
                .isInstanceOfSatisfying(ApiException.class,
                        ex -> assertThat(ex.code()).isEqualTo(ErrorCode.UNAUTHENTICATED));
    }

    @Test
    void uniqueKeyRaceSurfacesForTheErrorHandler() {
        when(users.existsByEmail("a@example.com")).thenReturn(false);
        when(users.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("UK_USERS_EMAIL"));
        assertThatThrownBy(() -> service.register(
                new RegisterRequest("Asha", "a@example.com", "Password1", "Password1")))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void sessionCookieIsSecureWhenConfigured() {
        assertThat(new SessionCookies(properties(true)).session("t").toString()).contains("Secure");
        assertThat(new SessionCookies(properties(true)).cleared().toString()).contains("Secure").contains("Max-Age=0");
        assertThat(new SessionCookies(properties(false)).session("t").toString()).doesNotContain("Secure");
    }

    @Test
    void secretsAreMaskedInToString() {
        assertThat(new RegisterRequest("A", "a@x.com", "Password1", "Password1").toString()).doesNotContain("Password1");
        assertThat(new LoginRequest("a@x.com", "Password1").toString()).doesNotContain("Password1");
        assertThat(new AuthService.LoginResult(null, "eyJabc").toString()).doesNotContain("eyJabc");
        assertThat(new AppProperties.Admin("a@x.com", "Admin-pass").toString()).doesNotContain("Admin-pass");
    }

    @Test
    void sessionUserKnowsItsRole() {
        assertThat(new SessionUser(1, "a@x.com", Role.ADMIN).isAdmin()).isTrue();
        assertThat(new SessionUser(1, "a@x.com", Role.GENERAL).isAdmin()).isFalse();
        assertThat(new SessionAuthentication(new SessionUser(3, "a@x.com", Role.ADMIN)).getName()).isEqualTo("3");
    }

    @Test
    void cookieResolverIgnoresOtherAndEmptyCookies() {
        var resolver = new CookieBearerTokenResolver();
        var request = new org.springframework.mock.web.MockHttpServletRequest();
        assertThat(resolver.resolve(request)).isNull();
        request.setCookies(new jakarta.servlet.http.Cookie("other", "x"),
                new jakarta.servlet.http.Cookie(SessionCookies.NAME, " "));
        assertThat(resolver.resolve(request)).isNull();
        request.addHeader("Authorization", "Bearer abc");
        assertThat(resolver.resolve(request)).isNull();
    }

    @Test
    void emailsNormaliseNull() {
        assertThat(Emails.normalise(null)).isNull();
        assertThat(Emails.normalise(" A@B.COM ")).isEqualTo("a@b.com");
    }
}
