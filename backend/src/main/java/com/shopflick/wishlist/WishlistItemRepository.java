package com.shopflick.wishlist;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WishlistItemRepository extends JpaRepository<WishlistItem, Long> {

    /** W1: one page of this user's items with each product and its category, newest saved first. */
    @Query(value = """
            SELECT w FROM WishlistItem w JOIN FETCH w.product p JOIN FETCH p.category
             WHERE w.userId = :userId ORDER BY w.createdAt DESC, w.id DESC""",
            countQuery = "SELECT COUNT(w) FROM WishlistItem w WHERE w.userId = :userId")
    Page<WishlistItem> findPage(@Param("userId") Long userId, Pageable pageable);

    /** W2: the saved product ids, newest first, bounded by the page size. */
    @Query("SELECT w.product.id FROM WishlistItem w WHERE w.userId = :userId ORDER BY w.createdAt DESC, w.id DESC")
    List<Long> findProductIds(@Param("userId") Long userId, Pageable pageable);

    long countByUserId(Long userId);

    boolean existsByUserIdAndProductId(Long userId, Long productId);

    /** An item only if it is in this user's wishlist; anyone else's is simply not found (F13-AC11). */
    Optional<WishlistItem> findByUserIdAndProductId(Long userId, Long productId);
}
