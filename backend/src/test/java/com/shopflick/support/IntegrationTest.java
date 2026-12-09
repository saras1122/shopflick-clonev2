package com.shopflick.support;

import com.shopflick.config.SecurityConfig;
import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Base for full-stack tests: real Spring context, in-memory H2 with the Flyway migrations, and
 * MockMvc through the whole filter chain (request id, security, CSRF). Every test starts with
 * empty tables, so tests never depend on each other. User and session-cookie helpers arrive
 * with Phase 2 (accounts).
 *
 * <p>Use {@link #xsrf()} for unsafe requests, not Spring Security's {@code csrf()} post-processor:
 * that one swaps the CSRF repository inside the cached context, and later tests then stop
 * receiving the real {@code XSRF-TOKEN} cookie.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTest {

    /** Tables filled by migrations (reference data) that survive between tests. */
    private static final List<String> REFERENCE_TABLES = List.of("FLYWAY_SCHEMA_HISTORY", "CATEGORIES");

    @Autowired
    protected MockMvcTester mvc;

    @Autowired
    protected JdbcTemplate jdbc;

    @BeforeEach
    void cleanDatabase() {
        List<String> tables = jdbc.queryForList(
                "SELECT table_name FROM information_schema.tables "
                        + "WHERE table_schema = 'PUBLIC' AND table_type = 'BASE TABLE'",
                String.class);
        jdbc.execute("SET REFERENTIAL_INTEGRITY FALSE");
        tables.stream()
                .filter(t -> !REFERENCE_TABLES.contains(t.toUpperCase()))
                .forEach(t -> jdbc.execute("TRUNCATE TABLE \"" + t + "\" RESTART IDENTITY"));
        jdbc.execute("SET REFERENTIAL_INTEGRITY TRUE");
    }

    /** Sends a matching XSRF-TOKEN cookie and X-XSRF-TOKEN header, as the browser client does. */
    protected static RequestPostProcessor xsrf() {
        return request -> {
            String token = UUID.randomUUID().toString();
            List<Cookie> cookies = new ArrayList<>(
                    request.getCookies() == null ? List.of() : Arrays.asList(request.getCookies()));
            cookies.add(new Cookie(SecurityConfig.CSRF_COOKIE, token));
            request.setCookies(cookies.toArray(Cookie[]::new));
            request.addHeader("X-XSRF-TOKEN", token);
            return request;
        };
    }
}
