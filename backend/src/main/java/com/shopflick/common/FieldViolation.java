package com.shopflick.common;

/** One entry of {@code errors[]} in a VALIDATION_FAILED problem. */
public record FieldViolation(String field, String message) {
}
