package com.shopflick.auth;

import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** A6–A7: public, CSRF-protected (F11). */
@RestController
@RequestMapping("/api/auth/password-reset")
class PasswordResetController {

    /** The one answer to every A6 request, so it never tells whether an account exists (F11-AC1). */
    static final String REQUEST_MESSAGE =
            "If an account exists for this email, we have sent a link to reset the password. It works for 30 minutes.";

    private final PasswordResetService service;
    private final SessionCookies cookies;

    PasswordResetController(PasswordResetService service, SessionCookies cookies) {
        this.service = service;
        this.cookies = cookies;
    }

    @PostMapping("/request")
    ResponseEntity<Map<String, String>> request(@Valid @RequestBody PasswordResetRequest body) {
        service.request(body.email());
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of("message", REQUEST_MESSAGE));
    }

    /** A7: the browser's own session (if any) ends too; everyone signs in again (F11-AC6). */
    @PostMapping("/confirm")
    ResponseEntity<Void> confirm(@Valid @RequestBody PasswordResetConfirmRequest body) {
        service.confirm(body.token(), body.password());
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookies.cleared().toString()).build();
    }
}
