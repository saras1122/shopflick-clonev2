package com.shopflick.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** A2–A5 (F1): TC-AUTH-01…15, 17. */
class AuthIntegrationTest extends IntegrationTest {

    private static String registerBody(String name, String email, String password, String confirm) {
        return """
                {"name":%s,"email":%s,"password":%s,"confirmPassword":%s}"""
                .formatted(json(name), json(email), json(password), json(confirm));
    }

    private static String loginBody(String email, String password) {
        return "{\"email\":%s,\"password\":%s}".formatted(json(email), json(password));
    }

    private static String json(String value) {
        return value == null ? "null" : "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    private MvcTestResult register(String body) {
        return mvc.post().uri("/api/auth/register").with(xsrf()).contentType(MediaType.APPLICATION_JSON).content(body)
                .exchange();
    }

    private MvcTestResult login(String email, String password) {
        return mvc.post().uri("/api/auth/login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content(loginBody(email, password)).exchange();
    }

    private static String sessionHeader(MvcTestResult result) {
        return result.getResponse().getHeaders(HttpHeaders.SET_COOKIE).stream()
                .filter(h -> h.startsWith(SessionCookies.NAME + "="))
                .findFirst().orElse(null);
    }

    private static Cookie sessionCookie(MvcTestResult result) {
        String header = sessionHeader(result);
        String value = header.substring(header.indexOf('=') + 1, header.indexOf(';'));
        return new Cookie(SessionCookies.NAME, value);
    }

    @Test
    void registerCreatesAGeneralUserWithoutSigningIn() { // TC-AUTH-01
        MvcTestResult result = register(registerBody("Asha", "asha@example.com", PASSWORD, PASSWORD));
        assertThat(result).hasStatus(201).hasHeader(HttpHeaders.LOCATION, "/api/auth/me");
        assertThat(result).bodyJson()
                .hasPathSatisfying("$.id", v -> v.assertThat().isNotNull())
                .hasPathSatisfying("$.name", v -> v.assertThat().isEqualTo("Asha"))
                .hasPathSatisfying("$.email", v -> v.assertThat().isEqualTo("asha@example.com"))
                .hasPathSatisfying("$.role", v -> v.assertThat().isEqualTo("GENERAL"))
                .hasPathSatisfying("$.createdAt", v -> v.assertThat().isNotNull())
                .doesNotHavePath("$.password")
                .doesNotHavePath("$.passwordHash");
        assertThat(sessionHeader(result)).isNull();
    }

    @Test
    void confirmPasswordMustMatch() { // TC-AUTH-02
        assertThat(register(registerBody("Asha", "asha@example.com", PASSWORD, "Password2")))
                .hasStatus(400)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("confirmPassword"));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
        "blank name        | '   '  | a@example.com | Password1 | name",
        "101-char name     | LONG   | a@example.com | Password1 | name",
        "bad email         | Asha   | not-an-email  | Password1 | email",
        "7-char password   | Asha   | a@example.com | Passwo1   | password",
        "73-byte password  | Asha   | a@example.com | HINDI     | password",
    })
    void fieldRulesAreEnforced(String label, String name, String email, String password, String field) { // TC-AUTH-03
        String actualName = "LONG".equals(name) ? "n".repeat(101) : name;
        // 25 Devanagari letters: 25 characters but 75 UTF-8 bytes, over BCrypt's 72-byte limit.
        String actualPassword = "HINDI".equals(password) ? "अ".repeat(25) : password;
        assertThat(register(registerBody(actualName, email, actualPassword, actualPassword)))
                .hasStatus(400)
                .bodyJson()
                .hasPathSatisfying("$.errors[*].field", v -> v.assertThat().asList().contains(field));
    }

    @Test
    void emailIsTrimmedAndLowerCased() { // TC-AUTH-04
        assertThat(register(registerBody("Asha", "  Asha@Example.COM ", PASSWORD, PASSWORD))).hasStatus(201);
        assertThat(userRepository.findByEmail("asha@example.com")).isPresent();
        assertThat(login("ASHA@example.com", PASSWORD)).hasStatusOk();
    }

    @Test
    void duplicateEmailInAnotherCaseIsTaken() { // TC-AUTH-05
        createUser("asha@example.com", Role.GENERAL);
        assertThat(register(registerBody("Asha", "ASHA@example.com", PASSWORD, PASSWORD)))
                .hasStatus(409)
                .bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("EMAIL_TAKEN"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("email"));
    }

    @Test
    void simultaneousRegistrationsGiveOneSuccessAndOneConflict() throws Exception { // TC-AUTH-06
        String body = registerBody("Asha", "race@example.com", PASSWORD, PASSWORD);
        CountDownLatch start = new CountDownLatch(1);
        Callable<Integer> attempt = () -> {
            start.await();
            return register(body).getResponse().getStatus();
        };
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<Integer> first = pool.submit(attempt);
            Future<Integer> second = pool.submit(attempt);
            start.countDown();
            assertThat(List.of(first.get(), second.get())).containsExactlyInAnyOrder(201, 409);
        }
        assertThat(userRepository.count()).isEqualTo(1);
    }

    @Test
    void roleInTheBodyIsIgnored() { // TC-AUTH-07
        String body = "{\"name\":\"Mallory\",\"email\":\"m@example.com\",\"password\":\"Password1\","
                + "\"confirmPassword\":\"Password1\",\"role\":\"ADMIN\"}";
        assertThat(register(body)).hasStatus(201)
                .bodyJson().hasPathSatisfying("$.role", v -> v.assertThat().isEqualTo("GENERAL"));
        assertThat(userRepository.findByEmail("m@example.com").orElseThrow().getRole()).isEqualTo(Role.GENERAL);
    }

    @Test
    void loginSetsTheSessionCookie() { // TC-AUTH-08
        createUser("asha@example.com", Role.GENERAL);
        MvcTestResult result = login("asha@example.com", PASSWORD);
        assertThat(result).hasStatusOk()
                .bodyJson().hasPathSatisfying("$.email", v -> v.assertThat().isEqualTo("asha@example.com"));
        assertThat(sessionHeader(result))
                .contains("HttpOnly")
                .contains("SameSite=Lax")
                .contains("Path=/")
                .contains("Max-Age=28800")
                .doesNotContain("Secure"); // cookie-secure is false outside prod-like profiles
        assertThat(result).bodyText().doesNotContain(sessionCookie(result).getValue());
    }

    @Test
    void wrongPasswordAndUnknownEmailLookTheSame() throws Exception { // TC-AUTH-09
        createUser("asha@example.com", Role.GENERAL);
        MvcTestResult wrongPassword = login("asha@example.com", "Wrong-password1");
        MvcTestResult unknownEmail = login("nobody@example.com", "Wrong-password1");
        assertThat(wrongPassword).hasStatus(401);
        assertThat(unknownEmail).hasStatus(401);
        assertThat(wrongPassword).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("BAD_CREDENTIALS"))
                .hasPathSatisfying("$.detail", v -> v.assertThat().isEqualTo("Email or password is incorrect"));
        String a = wrongPassword.getResponse().getContentAsString().replaceAll("\"requestId\":\"[^\"]*\"", "");
        String b = unknownEmail.getResponse().getContentAsString().replaceAll("\"requestId\":\"[^\"]*\"", "");
        assertThat(a).isEqualTo(b);
    }

    @Test
    void meReturnsTheSignedInUser() { // TC-AUTH-10
        User user = createUser("asha@example.com", Role.GENERAL);
        assertThat(mvc.get().uri("/api/auth/me").cookie(sessionFor(user)))
                .hasStatusOk()
                .bodyJson().hasPathSatisfying("$.id", v -> v.assertThat().isEqualTo(user.getId().intValue()));
        assertThat(mvc.get().uri("/api/auth/me"))
                .hasStatus(401)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("UNAUTHENTICATED"));
    }

    @Test
    void loginCookieWorksForMe() {
        createUser("asha@example.com", Role.GENERAL);
        Cookie session = sessionCookie(login("asha@example.com", PASSWORD));
        assertThat(mvc.get().uri("/api/auth/me").cookie(session)).hasStatusOk();
    }

    @Test
    void expiredTokenIsSignedOut() { // TC-AUTH-11
        Cookie session = sessionFor(createUser(Role.GENERAL));
        clock.advance(Duration.ofHours(8).minusSeconds(1));
        assertThat(mvc.get().uri("/api/auth/me").cookie(session)).hasStatusOk();
        clock.advance(Duration.ofSeconds(2));
        assertThat(mvc.get().uri("/api/auth/me").cookie(session)).hasStatus(401);
        assertThat(mvc.get().uri("/api/cart").cookie(session)).hasStatus(401);
    }

    @Test
    void forgedOrBrokenTokensAreSignedOutNeverAnError() { // TC-AUTH-12
        String valid = sessionFor(createUser(Role.GENERAL)).getValue();
        String[] parts = valid.split("\\.");
        String tampered = parts[0] + "." + parts[1] + "." + (parts[2].startsWith("A") ? "B" : "A") + parts[2].substring(1);
        String algNone = "eyJhbGciOiJub25lIn0." + parts[1] + ".";
        for (String token : List.of(tampered, algNone, "garbage", "a.b.c")) {
            assertThat(mvc.get().uri("/api/auth/me").cookie(new Cookie(SessionCookies.NAME, token)))
                    .as(token).hasStatus(401);
        }
    }

    @Test
    void staleCookieDoesNotBlockPublicEndpoints() {
        createUser("asha@example.com", Role.GENERAL);
        Cookie garbage = new Cookie(SessionCookies.NAME, "garbage");
        assertThat(mvc.get().uri("/api/auth/csrf").cookie(garbage)).hasStatus(204);
        assertThat(mvc.post().uri("/api/auth/login").cookie(garbage).with(xsrf())
                .contentType(MediaType.APPLICATION_JSON).content(loginBody("asha@example.com", PASSWORD)))
                .hasStatusOk();
    }

    @Test
    void tokenOfADeletedUserIsSignedOut() { // TC-AUTH-13
        User user = createUser(Role.GENERAL);
        Cookie session = sessionFor(user);
        userRepository.delete(user);
        assertThat(mvc.get().uri("/api/auth/me").cookie(session)).hasStatus(401);
    }

    @Test
    void tokenIssuedBeforeAPasswordChangeIsRejected() { // TC-AUTH-14
        User user = createUser(Role.GENERAL);
        Cookie session = sessionFor(user);
        clock.advance(Duration.ofSeconds(5));
        user.changePassword(passwordEncoder.encode("NewPassword1"), clock.instant());
        userRepository.save(user);
        assertThat(mvc.get().uri("/api/auth/me").cookie(session)).hasStatus(401);
        // The change counts from the next whole second (#33), so a sign-in in the same second must be repeated.
        assertThat(mvc.get().uri("/api/auth/me").cookie(sessionFor(user))).hasStatus(401);
        clock.advance(Duration.ofSeconds(1));
        assertThat(mvc.get().uri("/api/auth/me").cookie(sessionFor(user))).hasStatusOk();
    }

    @Test
    void fiveFailuresLockTheEmailForFifteenMinutes() { // TC-AUTH-15
        createUser("asha@example.com", Role.GENERAL);
        for (int i = 0; i < 5; i++) {
            assertThat(login("asha@example.com", "Wrong-password1")).hasStatus(401);
        }
        MvcTestResult locked = login("asha@example.com", PASSWORD);
        assertThat(locked).hasStatus(429).hasHeader(HttpHeaders.RETRY_AFTER, "900");
        assertThat(locked).bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("TOO_MANY_ATTEMPTS"));

        clock.advance(Duration.ofMinutes(14));
        assertThat(login("asha@example.com", PASSWORD)).hasStatus(429);
        clock.advance(Duration.ofMinutes(1));
        assertThat(login("asha@example.com", PASSWORD)).hasStatusOk();
    }

    @Test
    void successResetsTheFailureCount() {
        createUser("asha@example.com", Role.GENERAL);
        for (int i = 0; i < 4; i++) {
            login("asha@example.com", "Wrong-password1");
        }
        assertThat(login("asha@example.com", PASSWORD)).hasStatusOk();
        for (int i = 0; i < 4; i++) {
            assertThat(login("asha@example.com", "Wrong-password1")).hasStatus(401);
        }
        assertThat(login("asha@example.com", PASSWORD)).hasStatusOk();
    }

    @Test
    void logoutClearsTheCookieWithTheSameAttributes() { // TC-AUTH-17
        MvcTestResult result = mvc.post().uri("/api/auth/logout").cookie(shopper()).with(xsrf()).exchange();
        assertThat(result).hasStatus(204);
        assertThat(sessionHeader(result))
                .startsWith(SessionCookies.NAME + "=;")
                .contains("Max-Age=0")
                .contains("HttpOnly")
                .contains("SameSite=Lax")
                .contains("Path=/");
        // The browser drops the cookie, so the next request has none.
        assertThat(mvc.get().uri("/api/auth/me")).hasStatus(401);
    }

    @Test
    void everyAuthPostNeedsTheCsrfToken() {
        for (String path : List.of("/api/auth/register", "/api/auth/login", "/api/auth/logout")) {
            assertThat(mvc.post().uri(path).contentType(MediaType.APPLICATION_JSON).content("{}"))
                    .as(path).hasStatus(403);
        }
    }

    @Test
    void loginValidatesItsBody() {
        assertThat(mvc.post().uri("/api/auth/login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"\",\"password\":\"\"}"))
                .hasStatus(400)
                .bodyJson().hasPathSatisfying("$.errors.length()", v -> v.assertThat().isEqualTo(2));
    }
}
