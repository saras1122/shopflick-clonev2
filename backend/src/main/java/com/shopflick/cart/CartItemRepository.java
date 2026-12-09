package com.shopflick.cart;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    /** K1: the cart with each product and its category in one statement, oldest line first. */
    @Query("""
            SELECT ci FROM CartItem ci JOIN FETCH ci.product p JOIN FETCH p.category
             WHERE ci.userId = :userId ORDER BY ci.createdAt, ci.id""")
    List<CartItem> findCart(@Param("userId") Long userId);

    /** A line only if it belongs to this user; someone else's line is simply not found (F4-AC8). */
    Optional<CartItem> findByIdAndUserId(Long id, Long userId);

    boolean existsByUserIdAndProductId(Long userId, Long productId);

    /** Empties one shopper's cart after checkout; other carts are untouched (F5-AC6). */
    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM CartItem ci WHERE ci.userId = :userId")
    int deleteByUser(@Param("userId") Long userId);
}
