package com.shopflick.support;

import com.shopflick.auth.JwtService;
import com.shopflick.auth.Role;
import com.shopflick.auth.SessionCookies;
import com.shopflick.auth.User;
import com.shopflick.auth.UserRepository;
import com.shopflick.config.SecurityConfig;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicInteger;
import jakarta.servlet.http.Cookie;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Base for full-stack tests: real Spring context, in-memory H2 with the Flyway migrations, and
 * MockMvc through the whole filter chain (request id, security, CSRF). Every test starts with
 * empty tables, so tests never depend on each other, and the clock is reset to the real time.
 *
 * <p>Use {@link #xsrf()} for unsafe requests, not Spring Security's {@code csrf()} post-processor:
 * that one swaps the CSRF repository inside the cached context, and later tests then stop
 * receiving the real {@code XSRF-TOKEN} cookie.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestClockConfig.class)
public abstract class IntegrationTest {

    public static final String PASSWORD = "Password1";
    private static final AtomicInteger SEQ = new AtomicInteger();

    /** Tables filled by migrations (reference data) that survive between tests. */
    private static final List<String> REFERENCE_TABLES = List.of("FLYWAY_SCHEMA_HISTORY", "CATEGORIES");

    @Autowired
    protected MockMvcTester mvc;

    @Autowired
    protected JdbcTemplate jdbc;

    @Autowired
    protected MutableClock clock;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected JwtService jwtService;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    @BeforeEach
    void cleanDatabase() {
        clock.set(Instant.now());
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

    protected User createUser(Role role) {
        return createUser("user" + SEQ.incrementAndGet() + "@example.com", role);
    }

    protected User createUser(String email, Role role) {
        return userRepository.save(new User("Test " + role, email, passwordEncoder.encode(PASSWORD), role,
                clock.instant().minusSeconds(60)));
    }

    /** A valid session cookie for {@code user}, as sign-in would set it. */
    protected Cookie sessionFor(User user) {
        return new Cookie(SessionCookies.NAME, jwtService.issue(user.getId()));
    }

    /** Inserts an airpodes product without images and returns its id (for features that only need one). */
    protected long product(String name, String price, int stock, boolean archived) {
        var keys = new org.springframework.jdbc.support.GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                    INSERT INTO products (category_id, name, brand, mrp, selling_price, stock, archived, created_at, updated_at)
                    VALUES ((SELECT id FROM categories WHERE slug = 'airpodes'), ?, 'boAt', ?, ?, ?, ?, ?, ?)""",
                    new String[] {"ID"});
            var now = java.sql.Timestamp.from(clock.instant());
            statement.setString(1, name);
            statement.setBigDecimal(2, new java.math.BigDecimal(price));
            statement.setBigDecimal(3, new java.math.BigDecimal(price));
            statement.setInt(4, stock);
            statement.setBoolean(5, archived);
            statement.setTimestamp(6, now);
            statement.setTimestamp(7, now);
            return statement;
        }, keys);
        return keys.getKey().longValue();
    }

    protected Cookie shopper() {
        return sessionFor(createUser(Role.GENERAL));
    }

    protected Cookie admin() {
        return sessionFor(createUser(Role.ADMIN));
    }
}
