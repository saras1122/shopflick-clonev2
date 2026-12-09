package com.shopflick.common;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.health.registry.HealthContributorRegistry;

/** TC-F0-04 (F0-AC3). */
class ActuatorIntegrationTest extends IntegrationTest {

    @Test
    void healthIsPublicAndUpWithoutDetails() {
        assertThat(mvc.get().uri("/actuator/health"))
                .hasStatusOk()
                .bodyJson()
                .hasPathSatisfying("$.status", v -> v.assertThat().isEqualTo("UP"))
                .doesNotHavePath("$.components");
    }

    @Autowired
    private HealthContributorRegistry healthContributors;

    @Test
    void healthIncludesTheDatabase() {
        // Guests only see the overall status, so check that the database takes part in it.
        assertThat(healthContributors.getContributor("db")).isNotNull();
    }

    @Test
    void otherActuatorEndpointsAreNotExposed() {
        assertThat(mvc.get().uri("/actuator/env")).hasStatus(401);
    }
}
