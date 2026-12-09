package com.shopflick.config;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.shopflick.ShopflickApplication;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;

/** TC-F0-09 (F0-AC1): prod refuses to start with a missing or short JWT secret. */
class StartupValidationTest {

    private static final String MESSAGE = "SHOPFLICK_JWT_SECRET must be at least 32 bytes";

    @Test
    void missingSecretStopsStartUp() {
        assertThatThrownBy(() -> start("--shopflick.auth.jwt-secret=")).hasStackTraceContaining(MESSAGE);
    }

    @Test
    void shortSecretStopsStartUp() {
        assertThatThrownBy(() -> start("--shopflick.auth.jwt-secret=only-31-bytes-long-0123456789ab"))
                .hasStackTraceContaining(MESSAGE);
    }

    private static void start(String secretArg) {
        new SpringApplicationBuilder(ShopflickApplication.class)
                .profiles("prod")
                .run(secretArg,
                        "--spring.main.web-application-type=none",
                        "--spring.datasource.url=jdbc:h2:mem:startup;DB_CLOSE_DELAY=-1",
                        "--logging.structured.format.console=")
                .close();
    }
}
