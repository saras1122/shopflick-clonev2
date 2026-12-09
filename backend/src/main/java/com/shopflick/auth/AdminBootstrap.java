package com.shopflick.auth;

import com.shopflick.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first admin at start-up from {@code SHOPFLICK_ADMIN_EMAIL} / {@code _PASSWORD}
 * (F1-AC13, P-26). Idempotent; an existing user with that email is left unchanged. The password
 * is never logged.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AppProperties properties;
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public AdminBootstrap(AppProperties properties, UserRepository users, PasswordEncoder passwordEncoder, Clock clock) {
        this.properties = properties;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        AppProperties.Admin admin = properties.admin();
        if (!admin.isConfigured()) {
            log.info("No first admin configured (SHOPFLICK_ADMIN_EMAIL / SHOPFLICK_ADMIN_PASSWORD not set)");
            return;
        }
        String password = admin.password();
        int bytes = password.getBytes(StandardCharsets.UTF_8).length;
        if (password.length() < 8 || password.length() > 72 || bytes > 72) {
            throw new IllegalStateException("SHOPFLICK_ADMIN_PASSWORD must be 8-72 characters (at most 72 bytes)");
        }
        String email = Emails.normalise(admin.email());
        if (users.existsByEmail(email)) {
            log.warn("First admin {} already exists; leaving that account unchanged", email);
            return;
        }
        users.save(new User("Admin", email, passwordEncoder.encode(password), Role.ADMIN, clock.instant()));
        log.info("Created first admin {}", email);
    }
}
