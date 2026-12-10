package com.shopflick.config;

import com.shopflick.auth.CookieBearerTokenResolver;
import com.shopflick.auth.SessionUserConverter;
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
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationProvider;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;

/**
 * Deny by default (governing principles §3.1, F0-AC7): every public route is listed here and
 * everything else needs a signed-in user; {@code /api/admin/**} needs ADMIN. Sessions are
 * stateless: the HS256 token in the {@code SHOPFLICK_SESSION} cookie is checked on every request
 * by a {@link BearerTokenAuthenticationFilter} (ADR-0002). A token that fails (expired, tampered,
 * deleted user, issued before a password change) counts as signed out: protected routes answer 401 and public
 * routes keep working (F1-AC11).
 *
 * <p>CSRF: the token lives in the readable {@code XSRF-TOKEN} cookie and must be echoed in the
 * {@code X-XSRF-TOKEN} header on every unsafe request, signed in or not. {@code GET /api/auth/csrf}
 * issues it.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    /** On a 403 from the CSRF check only (API_SPEC §1). */
    public static final String CSRF_REJECTED_HEADER = "X-Csrf-Rejected";

    public static final String CSRF_COOKIE = "XSRF-TOKEN";

    @Bean
    @Order(2)
    SecurityFilterChain apiSecurity(HttpSecurity http, ProblemWriter problems, AppProperties properties,
            JwtDecoder jwtDecoder, SessionUserConverter sessionUserConverter) throws Exception {
        AuthenticationManager sessions = sessionManager(jwtDecoder, sessionUserConverter);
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
            // Not oauth2ResourceServer(): that configurer exempts every request carrying a bearer
            // token from CSRF, and ours travels in a cookie the browser sends on its own (#15).
            .addFilterBefore(sessionFilter(sessions, problems), AnonymousAuthenticationFilter.class)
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
                .requestMatchers(HttpMethod.GET, "/api/categories", "/api/products", "/api/products/*",
                        "/api/products/*/recommendations", "/api/images/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/logout",
                        "/api/auth/password-reset/request", "/api/auth/password-reset/confirm").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((request, response, ex) -> problems.write(
                    request, response, ErrorCode.UNAUTHENTICATED, "Please sign in to continue."))
                .accessDeniedHandler((request, response, ex) -> {
                    // The client retries once with a fresh token only when this header says the CSRF check failed.
                    if (ex instanceof CsrfException) {
                        response.setHeader(CSRF_REJECTED_HEADER, "true");
                    }
                    problems.write(request, response, ErrorCode.FORBIDDEN, ex instanceof CsrfException
                        ? "Your security token is missing or has expired. Reload the page and try again."
                        : "You do not have access to this resource.");
                }));
        return http.build();
    }

    /**
     * Reads the session cookie and authenticates it with {@code sessions}. Added by hand rather than
     * through {@code oauth2ResourceServer()} so cookie-authenticated requests still need the CSRF token.
     */
    static BearerTokenAuthenticationFilter sessionFilter(AuthenticationManager sessions, ProblemWriter problems) {
        BearerTokenAuthenticationConverter converter = new BearerTokenAuthenticationConverter();
        converter.setBearerTokenResolver(new CookieBearerTokenResolver());
        BearerTokenAuthenticationFilter filter = new BearerTokenAuthenticationFilter(sessions, converter);
        filter.setAuthenticationEntryPoint((request, response, ex) -> problems.write(
                request, response, ErrorCode.UNAUTHENTICATED, "Please sign in to continue."));
        return filter;
    }

    /**
     * Validates the cookie token and loads the user. Any failure becomes an anonymous request
     * instead of an error, so a stale cookie never blocks sign-in or public pages; authorization
     * then answers 401 where a user is required.
     */
    static AuthenticationManager sessionManager(JwtDecoder decoder, SessionUserConverter converter) {
        JwtAuthenticationProvider provider = new JwtAuthenticationProvider(decoder);
        provider.setJwtAuthenticationConverter(converter);
        return authentication -> {
            try {
                return provider.authenticate(authentication);
            } catch (AuthenticationException e) {
                return new AnonymousAuthenticationToken("expired-session", "anonymousUser",
                        AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS"));
            }
        };
    }

    /** BCrypt with strength 10 (governing principles §3). */
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }

    /** Profile {@code e2e} only: the captured-mail reader for Playwright. The bean, and so the route, never exists elsewhere. */
    @Bean
    @Order(1)
    @Profile("e2e")
    SecurityFilterChain testMailSecurity(HttpSecurity http) throws Exception {
        http
            .securityMatcher("/api/test/mail")
            .authorizeHttpRequests(auth -> auth.requestMatchers(HttpMethod.GET).permitAll().anyRequest().denyAll());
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
