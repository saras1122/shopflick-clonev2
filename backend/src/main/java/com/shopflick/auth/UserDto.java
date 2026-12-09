package com.shopflick.auth;

import java.time.Instant;

/** The only user shape the API returns (F1-AC14): never a hash or a token. */
public record UserDto(Long id, String name, String email, Role role, Instant createdAt) {
}
