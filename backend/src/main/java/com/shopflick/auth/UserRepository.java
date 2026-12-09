package com.shopflick.auth;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    /** {@code email} must already be normalised (trimmed, lower-case). */
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    /** U1 search: {@code pattern} comes from {@code LikeEscaper.contains}, so it is lower-case and escaped. */
    @Query("""
            SELECT u FROM User u
             WHERE LOWER(u.name) LIKE :pattern ESCAPE '\\' OR LOWER(u.email) LIKE :pattern ESCAPE '\\'""")
    Page<User> search(@Param("pattern") String pattern, Pageable pageable);

    /**
     * Locks every admin row until the transaction ends, so two admins demoting each other one at a
     * time cannot leave the shop without an admin (F7-AC5). Returns the admin ids as committed now.
     */
    @Query(nativeQuery = true, value = "SELECT id FROM users WHERE role = 'ADMIN' FOR UPDATE")
    List<Long> lockAdmins();

    /** Locks one user's row until the transaction ends, so that user's reset requests queue (F11-AC7). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.email = :email")
    Optional<User> lockByEmail(@Param("email") String email);
}
