package com.shopflick.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;

/** TC-F0-07 (F0-AC6): OpenAPI and Swagger UI exist in dev. */
@ActiveProfiles(value = {"dev", "test"}, inheritProfiles = false)
class DevProfileIntegrationTest extends IntegrationTest {

    @Test
    void openApiAndSwaggerUiAreServed() {
        assertThat(mvc.get().uri("/v3/api-docs"))
                .hasStatusOk()
                .bodyJson().hasPathSatisfying("$.info.title", v -> v.assertThat().isEqualTo("ShopFlick API"));
        assertThat(mvc.get().uri("/swagger-ui.html")).hasStatus3xxRedirection();
    }
}
