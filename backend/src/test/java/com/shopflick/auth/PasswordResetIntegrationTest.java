package com.shopflick.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.shopflick.mail.MailGateway;
import com.shopflick.mail.MailMessage;
import com.shopflick.support.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** TC-PWD-01…12 (F11). */
class PasswordResetIntegrationTest extends IntegrationTest {

    private static final Pattern LINK = Pattern.compile("http://localhost:3000/reset-password\\?token=([A-Za-z0-9_-]+)");
    private static final String NEW_PASSWORD = "NewPassword9";

    @MockitoSpyBean
    private MailGateway mail;

    private User asha;

    @BeforeEach
    void setUp() {
        clearInvocations(mail);
        asha = createUser("asha@example.com", Role.GENERAL);
    }

    private MvcTestResult request(String email) {
        return mvc.post().uri("/api/auth/password-reset/request").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\"}").exchange();
    }

    private MvcTestResult confirm(String token, String password, String confirmPassword) {
        return mvc.post().uri("/api/auth/password-reset/confirm").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + token + "\",\"password\":\"" + password + "\",\"confirmPassword\":\""
                        + confirmPassword + "\"}")
                .exchange();
    }

    private MvcTestResult login(String password) {
        return mvc.post().uri("/api/auth/login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"asha@example.com\",\"password\":\"" + password + "\"}").exchange();
    }

    private List<MailMessage> sent(int count) {
        ArgumentCaptor<MailMessage> captor = ArgumentCaptor.forClass(MailMessage.class);
        verify(mail, times(count)).send(captor.capture());
        return captor.getAllValues();
    }

    /** Requests a link and returns the raw token from the mail. */
    private String requestToken() {
        clearInvocations(mail);
        assertThat(request("asha@example.com")).hasStatus(202);
        Matcher link = LINK.matcher(sent(1).getFirst().body());
        assertThat(link.find()).isTrue();
        return link.group(1);
    }

    @Test
    void aKnownEmailGetsAMailWithTheLink() { // TC-PWD-01
        MvcTestResult result = request(" Asha@Example.com ");
        assertThat(result).hasStatus(202).bodyJson().extractingPath("$.message")
                .isEqualTo(PasswordResetController.REQUEST_MESSAGE);
        MailMessage message = sent(1).getFirst();
        assertThat(message.to()).isEqualTo("asha@example.com");
        assertThat(message.subject()).isEqualTo("Reset your ShopFlick password");
        assertThat(LINK.matcher(message.body()).find()).isTrue();
    }

    @Test
    void anUnknownEmailGetsTheSameAnswerAndNoMail() throws Exception { // TC-PWD-02
        String known = request("asha@example.com").getResponse().getContentAsString();
        clearInvocations(mail);
        MvcTestResult unknown = request("nobody@example.com");
        assertThat(unknown).hasStatus(202);
        assertThat(unknown.getResponse().getContentAsString()).isEqualTo(known);
        verify(mail, never()).send(any());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM password_reset_tokens", Integer.class)).isEqualTo(1);
    }

    @Test
    void onlyTheHashIsStored() { // TC-PWD-03
        String token = requestToken();
        List<String> stored = jdbc.queryForList("SELECT token_hash FROM password_reset_tokens", String.class);
        assertThat(stored).containsExactly(PasswordResetService.sha256Hex(token));
        assertThat(stored.getFirst()).matches("[0-9a-f]{64}").doesNotContain(token);
    }

    @Test
    void theTokenIs256BitsOfBase64Url() { // TC-PWD-04
        String token = requestToken();
        assertThat(token).matches("[A-Za-z0-9_-]{43}");
        assertThat(Base64.getUrlDecoder().decode(token)).hasSize(32);
    }

    @Test
    void confirmChangesThePasswordAndUsesTheToken() { // TC-PWD-05
        String token = requestToken();
        MvcTestResult result = confirm(token, NEW_PASSWORD, NEW_PASSWORD);
        assertThat(result).hasStatus(204);
        assertThat(result.getResponse().getHeader("Set-Cookie")).startsWith(SessionCookies.NAME + "=;").contains("Max-Age=0");
        assertThat(login(PASSWORD)).hasStatus(401);
        assertThat(login(NEW_PASSWORD)).hasStatusOk();
        assertThat(jdbc.queryForObject("SELECT used_at IS NOT NULL FROM password_reset_tokens", Boolean.class)).isTrue();
    }

    @Test
    void aTokenWorksOnce() { // TC-PWD-06
        String token = requestToken();
        assertThat(confirm(token, NEW_PASSWORD, NEW_PASSWORD)).hasStatus(204);
        assertThat(confirm(token, "Another1pass", "Another1pass")).hasStatus(400).bodyJson()
                .extractingPath("$.code").isEqualTo("INVALID_RESET_TOKEN");
        assertThat(login(NEW_PASSWORD)).hasStatusOk();
    }

    @Test
    void aTokenExpiresAfterThirtyMinutes() { // TC-PWD-07
        String token = requestToken();
        clock.advance(Duration.ofMinutes(31));
        assertThat(confirm(token, NEW_PASSWORD, NEW_PASSWORD)).hasStatus(400).bodyJson()
                .extractingPath("$.code").isEqualTo("INVALID_RESET_TOKEN");
        assertThat(login(PASSWORD)).hasStatusOk();
    }

    @Test
    void anUnknownTokenIsRefused() { // TC-PWD-08
        requestToken();
        assertThat(confirm(PasswordResetService.newToken(), NEW_PASSWORD, NEW_PASSWORD)).hasStatus(400).bodyJson()
                .extractingPath("$.detail").isEqualTo("This reset link is invalid or has expired. Request a new one.");
    }

    @Test
    void aNewRequestEndsTheEarlierToken() { // TC-PWD-09
        String first = requestToken();
        String second = requestToken();
        assertThat(confirm(first, NEW_PASSWORD, NEW_PASSWORD)).hasStatus(400);
        assertThat(confirm(second, NEW_PASSWORD, NEW_PASSWORD)).hasStatus(204);
    }

    @Test
    void sessionsFromBeforeTheResetStopWorking() { // TC-PWD-10
        Cookie before = sessionFor(asha);
        assertThat(mvc.get().uri("/api/auth/me").cookie(before)).hasStatusOk();
        String token = requestToken();
        clock.advance(Duration.ofSeconds(2));
        assertThat(confirm(token, NEW_PASSWORD, NEW_PASSWORD)).hasStatus(204);
        assertThat(mvc.get().uri("/api/auth/me").cookie(before)).hasStatus(401);
    }

    @Test
    void aSessionFromTheSameSecondAsTheResetEndsToo() { // TC-PWD-10, #33
        // A whole second after the user's password was set (clock - 60 s), built from the test clock (#51).
        java.time.Instant base = clock.instant().truncatedTo(java.time.temporal.ChronoUnit.SECONDS).plusSeconds(60);
        clock.set(base.plusMillis(50));
        String token = requestToken();
        clock.set(base.plusMillis(100));
        Cookie sameSecond = sessionFor(asha);
        assertThat(mvc.get().uri("/api/auth/me").cookie(sameSecond)).hasStatusOk();
        clock.set(base.plusMillis(900));
        assertThat(confirm(token, NEW_PASSWORD, NEW_PASSWORD)).hasStatus(204);
        assertThat(mvc.get().uri("/api/auth/me").cookie(sameSecond)).hasStatus(401);
        clock.set(base.plusSeconds(1));
        assertThat(mvc.get().uri("/api/auth/me").cookie(sessionFor(asha))).hasStatusOk();
    }

    @Test
    void theFourthRequestInAnHourSendsNothing() { // TC-PWD-11
        for (int i = 0; i < 4; i++) {
            assertThat(request("asha@example.com")).hasStatus(202);
        }
        sent(3);
        clock.advance(Duration.ofMinutes(61));
        clearInvocations(mail);
        assertThat(request("asha@example.com")).hasStatus(202);
        sent(1);
    }

    @Test
    void confirmChecksThePassword() { // TC-PWD-12
        String token = requestToken();
        assertThat(confirm(token, NEW_PASSWORD, "Different9")).hasStatus(400).bodyJson()
                .extractingPath("$.code").isEqualTo("VALIDATION_FAILED");
        assertThat(confirm(token, "short", "short")).hasStatus(400).bodyJson()
                .extractingPath("$.errors[0].field").isEqualTo("password");
        assertThat(confirm("", NEW_PASSWORD, NEW_PASSWORD)).hasStatus(400);
        // The token survives a refused form.
        assertThat(confirm(token, NEW_PASSWORD, NEW_PASSWORD)).hasStatus(204);
    }

    @Test
    void requestValidatesTheEmailAndNeedsCsrf() { // A6 errors
        assertThat(request("not-an-email")).hasStatus(400).bodyJson().extractingPath("$.code").isEqualTo("VALIDATION_FAILED");
        assertThat(mvc.post().uri("/api/auth/password-reset/request").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"asha@example.com\"}")).hasStatus(403);
        verify(mail, never()).send(any());
    }

    @Test
    void thePurgeDeletesTokensOlderThanSevenDays(@Autowired PasswordResetPurge purge) {
        requestToken();
        clock.advance(Duration.ofDays(6));
        requestToken();
        clock.advance(Duration.ofDays(2));
        assertThat(purge.run()).isEqualTo(1);
        assertThat(purge.run()).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM password_reset_tokens", Integer.class)).isEqualTo(1);
    }

    @Test
    void theTestMailReaderDoesNotExistOutsideTheE2eProfile() {
        assertThat(mvc.get().uri("/api/test/mail").param("to", "asha@example.com")).hasStatus(401);
        assertThat(mvc.get().uri("/api/test/mail").param("to", "asha@example.com").cookie(sessionFor(asha))).hasStatus(404);
    }
}
