package com.shopflick.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpStatusCode;

class ErrorCodeTest {

    @ParameterizedTest
    @CsvSource({"400,VALIDATION_FAILED", "401,UNAUTHENTICATED", "403,FORBIDDEN", "404,NOT_FOUND",
            "405,METHOD_NOT_ALLOWED", "406,NOT_ACCEPTABLE", "409,CONFLICT", "413,FILE_TOO_LARGE",
            "415,UNSUPPORTED_MEDIA_TYPE", "429,TOO_MANY_ATTEMPTS", "418,BAD_REQUEST", "500,INTERNAL_ERROR",
            "503,INTERNAL_ERROR"})
    void genericCodeForStatus(int status, ErrorCode expected) {
        assertThat(ErrorCode.forStatus(HttpStatusCode.valueOf(status))).isEqualTo(expected);
    }

    @Test
    void conflictCodesAre409() {
        assertThat(ErrorCode.EMAIL_TAKEN.status().value()).isEqualTo(409);
        assertThat(ErrorCode.TOO_MANY_ATTEMPTS.status().value()).isEqualTo(429);
    }

    @Test
    void constraintNamesMapToCodes() {
        assertThat(ConstraintErrorCodes.resolve("violation: PUBLIC.uk_users_email_INDEX_4"))
                .contains(ErrorCode.EMAIL_TAKEN);
        assertThat(ConstraintErrorCodes.resolve("UK_CART_ITEMS_USER_PRODUCT")).contains(ErrorCode.CART_ITEM_EXISTS);
        assertThat(ConstraintErrorCodes.resolve("something else")).isEqualTo(Optional.empty());
        assertThat(ConstraintErrorCodes.resolve(null)).isEmpty();
    }

    @Test
    void apiExceptionCarriesProperties() {
        ApiException ex = ApiException.conflict(ErrorCode.CART_EMPTY, "Your cart is empty").with("a", 1);
        assertThat(ex.code()).isEqualTo(ErrorCode.CART_EMPTY);
        assertThat(ex.getMessage()).isEqualTo("Your cart is empty");
        assertThat(ex.properties()).containsEntry("a", 1);
    }
}
