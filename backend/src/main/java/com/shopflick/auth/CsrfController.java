package com.shopflick.auth;

import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** A1 {@code GET /api/auth/csrf}: sets the {@code XSRF-TOKEN} cookie and returns 204 (API_SPEC §2). */
@RestController
@RequestMapping("/api/auth")
class CsrfController {

    @GetMapping("/csrf")
    ResponseEntity<Void> csrf(CsrfToken token) {
        // Reading the deferred token makes the repository write the cookie.
        token.getToken();
        return ResponseEntity.noContent().build();
    }
}
