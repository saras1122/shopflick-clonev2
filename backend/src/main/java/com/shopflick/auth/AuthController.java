package com.shopflick.auth;

import jakarta.validation.Valid;
import java.net.URI;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** A2–A5 (API_SPEC §2). */
@RestController
@RequestMapping("/api/auth")
class AuthController {

    private final AuthService authService;
    private final SessionCookies cookies;

    AuthController(AuthService authService, SessionCookies cookies) {
        this.authService = authService;
        this.cookies = cookies;
    }

    /** A2: 201 with the user; no session cookie (the user signs in next, F1-AC7). */
    @PostMapping("/register")
    ResponseEntity<UserDto> register(@Valid @RequestBody RegisterRequest request) {
        UserDto user = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).location(URI.create("/api/auth/me")).body(user);
    }

    /** A3: 200 with the user and the session cookie. The token never appears in the body. */
    @PostMapping("/login")
    ResponseEntity<UserDto> login(@Valid @RequestBody LoginRequest request) {
        AuthService.LoginResult result = authService.login(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookies.session(result.token()).toString())
                .body(result.user());
    }

    /** A4: clears the cookie with the same attributes it was set with. */
    @PostMapping("/logout")
    ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookies.cleared().toString()).build();
    }

    /** A5. */
    @GetMapping("/me")
    UserDto me(@AuthenticationPrincipal SessionUser user) {
        return authService.me(user);
    }
}
