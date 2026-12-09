package com.shopflick.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.shopflick.config.AppProperties;
import com.shopflick.support.IntegrationTest;
import java.time.Duration;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** TC-AUTH-18 (F1-AC13). */
@ExtendWith(OutputCaptureExtension.class)
class AdminBootstrapIntegrationTest extends IntegrationTest {

    private AdminBootstrap bootstrap(String email, String password) {
        AppProperties properties = new AppProperties(
                new AppProperties.Auth("x".repeat(32), false, Duration.ofHours(8)),
                new AppProperties.Admin(email, password),
                new AppProperties.Images("target/test-images"), new AppProperties.Seed(false),
                ZoneId.of("Asia/Kolkata"), "http://localhost:3000");
        return new AdminBootstrap(properties, userRepository, passwordEncoder, clock);
    }

    private static void run(AdminBootstrap bootstrap) {
        bootstrap.run(new DefaultApplicationArguments());
    }

    @Test
    void createsTheAdminOnceAndNeverLogsThePassword(CapturedOutput output) {
        run(bootstrap(" Boss@Example.com ", "Admin-pass-123"));
        User admin = userRepository.findByEmail("boss@example.com").orElseThrow();
        assertThat(admin.getRole()).isEqualTo(Role.ADMIN);
        assertThat(passwordEncoder.matches("Admin-pass-123", admin.getPasswordHash())).isTrue();

        run(bootstrap("boss@example.com", "Admin-pass-123"));
        assertThat(userRepository.count()).isEqualTo(1);
        assertThat(output).doesNotContain("Admin-pass-123");
    }

    @Test
    void doesNothingWhenNotConfigured() {
        run(bootstrap(null, null));
        run(bootstrap("boss@example.com", " "));
        assertThat(userRepository.count()).isZero();
    }

    @Test
    void leavesAnExistingUserUnchanged(CapturedOutput output) {
        User existing = createUser("boss@example.com", Role.GENERAL);
        run(bootstrap("boss@example.com", "Admin-pass-123"));
        User after = userRepository.findByEmail("boss@example.com").orElseThrow();
        assertThat(after.getRole()).isEqualTo(Role.GENERAL);
        assertThat(after.getPasswordHash()).isEqualTo(existing.getPasswordHash());
        assertThat(output).contains("already exists");
    }

    @Test
    void rejectsAPasswordOutsideThePolicy() {
        assertThatThrownBy(() -> run(bootstrap("boss@example.com", "short")))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("8-72");
        assertThatThrownBy(() -> run(bootstrap("boss@example.com", "अ".repeat(25))))
                .isInstanceOf(IllegalStateException.class);
    }
}
