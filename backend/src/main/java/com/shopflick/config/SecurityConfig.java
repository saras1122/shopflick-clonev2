package com.shopflick.config;

import com.shopflick.common.ErrorCode;
import com.shopflick.common.ProblemWriter;
import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/**
 * Deny by default (governing principles §3.1, F0-AC7): every public route is listed here and
 * everything else needs a signed-in user; {@code /api/admin/**} needs ADMIN. Sessions are
 * stateless; the session cookie filter arrives with Phase 2 (ADR-0002).
 *
 * <p>CSRF: the token lives in the readable {@code XSRF-TOKEN} cookie and must be echoed in the
 * {@code X-XSRF-TOKEN} header on every unsafe request. {@code GET /api/auth/csrf} issues it.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    public static final String CSRF_COOKIE = "XSRF-TOKEN";

    @Bean
    @Order(2)
    SecurityFilterChain apiSecurity(HttpSecurity http, ProblemWriter problems, AppProperties properties)
            throws Exception {
        CookieCsrfTokenRepository csrfTokens = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfTokens.setCookieCustomizer(cookie -> cookie
                .path("/")
                .sameSite("Lax")
                .secure(properties.auth().cookieSecure()));

        http
            .csrf(csrf -> csrf
                .csrfTokenRepository(csrfTokens)
                // Plain (non-masked) handler: the SPA sends back exactly the cookie value.
                .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
            .cors(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .requestCache(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(h -> h
                .frameOptions(f -> f.deny())
                .referrerPolicy(r -> r.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN)))
            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers("/actuator/health", "/actuator/health/**", "/actuator/info").permitAll()
                // Served only where springdoc is enabled (dev); elsewhere these paths are 404.
                .requestMatchers("/v3/api-docs", "/v3/api-docs/**", "/swagger-ui.html", "/swagger-ui/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/auth/csrf").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((request, response, ex) -> problems.write(
                    request, response, ErrorCode.UNAUTHENTICATED, "Please sign in to continue."))
                .accessDeniedHandler((request, response, ex) -> problems.write(
                    request, response, ErrorCode.FORBIDDEN, ex instanceof CsrfException
                        ? "Your security token is missing or has expired. Reload the page and try again."
                        : "You do not have access to this resource.")));
        return http.build();
    }

    /** The H2 console (dev only) needs frames and its own forms, so it gets a separate chain. */
    @Bean
    @Order(1)
    @Profile("dev")
    SecurityFilterChain h2ConsoleSecurity(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/h2-console/**")
            .csrf(AbstractHttpConfigurer::disable)
            .headers(h -> h.frameOptions(f -> f.sameOrigin()))
            .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
        return http.build();
    }
}
