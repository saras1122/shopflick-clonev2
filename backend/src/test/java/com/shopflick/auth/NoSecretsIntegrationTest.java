package com.shopflick.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.lang.reflect.RecordComponent;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;

/** TC-AUTH-19 (F1-AC14): no password, hash or token in any DTO, response body or log line. */
@ExtendWith(OutputCaptureExtension.class)
class NoSecretsIntegrationTest extends IntegrationTest {

    private static final Pattern JWT = Pattern.compile("eyJ[\\w-]+\\.[\\w-]+\\.");
    private static final List<String> FORBIDDEN_COMPONENTS = List.of("password", "passwordhash", "hash", "token");

    @Test
    void noResponseRecordCarriesSecrets() throws Exception {
        List<Class<?>> dtos = new ClassFileImporter()
                .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
                .importPackages("com.shopflick").stream()
                .filter(c -> c.getSimpleName().endsWith("Dto"))
                .map(JavaClass::reflect)
                .toList();
        assertThat(dtos).isNotEmpty();
        for (Class<?> dto : dtos) {
            assertThat(dto.isRecord()).as(dto.getName() + " is a record").isTrue();
            for (RecordComponent component : dto.getRecordComponents()) {
                assertThat(FORBIDDEN_COMPONENTS).as(dto.getName() + "." + component.getName())
                        .doesNotContain(component.getName().toLowerCase(Locale.ROOT));
            }
        }
    }

    @Test
    void authResponsesAndLogsContainNoSecrets(CapturedOutput output) throws Exception {
        String register = mvc.post().uri("/api/auth/register").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Asha\",\"email\":\"asha@example.com\",\"password\":\"Secret-pass-1\","
                        + "\"confirmPassword\":\"Secret-pass-1\"}")
                .exchange().getResponse().getContentAsString();
        var loginResult = mvc.post().uri("/api/auth/login").with(xsrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"asha@example.com\",\"password\":\"Secret-pass-1\"}").exchange();
        String login = loginResult.getResponse().getContentAsString();
        String token = loginResult.getResponse().getHeader("Set-Cookie").split("[=;]")[1];
        String me = mvc.get().uri("/api/auth/me")
                .cookie(new jakarta.servlet.http.Cookie(SessionCookies.NAME, token))
                .exchange().getResponse().getContentAsString();

        for (String body : List.of(register, login, me)) {
            assertThat(body).doesNotContainIgnoringCase("password").doesNotContain("$2a$").doesNotContain("$2b$");
            assertThat(JWT.matcher(body).find()).as(body).isFalse();
        }
        assertThat(output).doesNotContain("Secret-pass-1").doesNotContain("$2a$").doesNotContain(token);
    }
}
