package com.shopflick.support;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

/**
 * Test-only endpoints that raise each kind of error, so the error contract (F0-AC4) can be
 * tested before any feature exists. Lives in test sources and loads only in the test profile.
 */
@RestController
@Profile("test")
@RequestMapping("/api/test-probe")
class ProbeController {

    record ProbeRequest(@NotBlank String name, @Min(1) int quantity) {
    }

    private final Validator validator;

    ProbeController(Validator validator) {
        this.validator = validator;
    }

    @PostMapping
    Map<String, Object> post(@Valid @RequestBody ProbeRequest request) {
        return Map.of("name", request.name(), "quantity", request.quantity());
    }

    @GetMapping("/insufficient-stock")
    void insufficientStock() {
        throw ApiException.conflict(ErrorCode.INSUFFICIENT_STOCK, "Some items are no longer available.")
                .with("lines", List.of(Map.of("productId", 42, "requested", 3, "available", 1)));
    }

    @GetMapping("/missing")
    void missing() {
        throw ApiException.notFound("Order");
    }

    @GetMapping("/boom")
    void boom() {
        throw new IllegalStateException("secret internals at com.shopflick.Internal");
    }

    @GetMapping("/duplicate-email")
    void duplicateEmail() {
        throw new DataIntegrityViolationException("could not execute statement", new RuntimeException(
                "Unique index or primary key violation: \"PUBLIC.UK_USERS_EMAIL_INDEX_4 ON PUBLIC.USERS(EMAIL)\""));
    }

    @GetMapping("/unknown-constraint")
    void unknownConstraint() {
        throw new DataIntegrityViolationException("x", new RuntimeException("Check constraint violation: CK_SOMETHING"));
    }

    @GetMapping("/stale")
    void stale() {
        throw new OptimisticLockingFailureException("row was updated by another transaction");
    }

    @GetMapping("/typed/{id}")
    long typed(@PathVariable long id) {
        return id;
    }

    @GetMapping("/param")
    int param(@RequestParam @Min(1) int page) {
        return page;
    }

    @GetMapping("/constraint")
    void constraint() {
        throw new ConstraintViolationException(validator.validate(new ProbeRequest("", 0)));
    }

    @GetMapping("/too-large")
    void tooLarge() {
        throw new MaxUploadSizeExceededException(5 * 1024 * 1024);
    }

    @GetMapping("/denied")
    void denied() {
        throw new AccessDeniedException("not yours");
    }

    @GetMapping("/bad-credentials")
    void badCredentials() {
        throw new BadCredentialsException("bad");
    }
}
