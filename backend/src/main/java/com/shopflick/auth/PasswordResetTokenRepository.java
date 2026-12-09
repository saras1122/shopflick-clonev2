package com.shopflick.auth;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** {@code password_reset_tokens} (V7). Holds hashes only; the raw token never reaches the database. */
@Repository
public class PasswordResetTokenRepository {

    /** A token that can still be used: its row and its user. */
    public record Usable(long id, long userId) {
    }

    private final JdbcTemplate jdbc;

    public PasswordResetTokenRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public int countCreatedSince(long userId, Instant since) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM password_reset_tokens WHERE user_id = ? AND created_at > ?",
                Integer.class, userId, Timestamp.from(since));
        return count == null ? 0 : count;
    }

    /** Ends every unused token of the user (F11-AC5). */
    public void invalidateUnused(long userId, Instant now) {
        jdbc.update("UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL",
                Timestamp.from(now), userId);
    }

    public void insert(long userId, String tokenHash, Instant expiresAt, Instant now) {
        jdbc.update("INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?)",
                userId, tokenHash, Timestamp.from(expiresAt), Timestamp.from(now));
    }

    public Optional<Usable> findUsable(String tokenHash, Instant now) {
        return jdbc.query("""
                SELECT id, user_id FROM password_reset_tokens
                WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
                """, (rs, row) -> new Usable(rs.getLong(1), rs.getLong(2)), tokenHash, Timestamp.from(now))
                .stream().findFirst();
    }

    /** Marks the token used if nobody else has: {@code false} means a parallel request won. */
    public boolean markUsed(long id, Instant now) {
        return jdbc.update("UPDATE password_reset_tokens SET used_at = ? WHERE id = ? AND used_at IS NULL",
                Timestamp.from(now), id) == 1;
    }

    public int deleteCreatedBefore(Instant cutoff) {
        return jdbc.update("DELETE FROM password_reset_tokens WHERE created_at < ?", Timestamp.from(cutoff));
    }
}
