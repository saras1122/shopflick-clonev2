package com.shopflick.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** OpenAPI metadata. springdoc itself is enabled only in the dev profile (F0-AC6). */
@Configuration(proxyBeanMethods = false)
class OpenApiConfig {

    @Bean
    OpenAPI shopflickOpenApi() {
        return new OpenAPI().info(new Info()
                .title("ShopFlick API")
                .version("v2")
                .description("REST API of ShopFlick v2. The contract is documented in docs/API_SPEC.md."));
    }
}
