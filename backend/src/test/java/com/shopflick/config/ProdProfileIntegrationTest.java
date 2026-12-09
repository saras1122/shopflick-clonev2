package com.shopflick.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.ActiveProfiles;

/** TC-F0-07 (F0-AC6): the prod profile serves neither OpenAPI nor Swagger UI. */
@ActiveProfiles(value = {"prod", "test"}, inheritProfiles = false)
class ProdProfileIntegrationTest extends IntegrationTest {

    @Autowired
    private AppProperties properties;

    @Test
    void openApiAndSwaggerUiAreAbsent() {
        assertThat(mvc.get().uri("/v3/api-docs")).hasStatus(404);
        assertThat(mvc.get().uri("/swagger-ui.html")).hasStatus(404);
    }

    @Test
    void secretIsNeverPrinted() {
        assertThat(properties.auth().toString()).doesNotContain(properties.auth().jwtSecret());
    }
}
