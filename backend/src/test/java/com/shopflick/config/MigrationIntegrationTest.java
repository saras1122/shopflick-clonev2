package com.shopflick.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import java.io.IOException;
import java.util.Arrays;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.flywaydb.core.api.MigrationState;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

/**
 * TC-F0-12 (ADR-0003): every migration file is applied, in order and successfully, to the empty H2 database the
 * test context starts with; the context itself only starts because Hibernate's {@code ddl-auto: validate} accepts
 * the resulting schema.
 */
class MigrationIntegrationTest extends IntegrationTest {

    @Autowired
    private Flyway flyway;

    @Test
    void everyMigrationIsAppliedSuccessfully() throws IOException {
        int files = new PathMatchingResourcePatternResolver().getResources("classpath:db/migration/V*__*.sql").length;
        MigrationInfo[] applied = flyway.info().applied();
        assertThat(applied).hasSize(files).allMatch(info -> info.getState() == MigrationState.SUCCESS);
        assertThat(Arrays.stream(applied).map(info -> info.getVersion().getVersion()))
                .startsWith("1", "2", "3", "4", "5", "6", "7", "8");
        assertThat(flyway.info().pending()).isEmpty();
    }
}
