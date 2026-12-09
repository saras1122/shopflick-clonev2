package com.shopflick.order;

import java.util.Collection;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    /** The next order number (F5-AC12). */
    @Query(value = "SELECT NEXT VALUE FOR order_number_seq", nativeQuery = true)
    long nextNumber();

    /**
     * Locks the shopper's user row until the transaction ends, so two checkouts by one user run one
     * after the other: the second finds the cart empty (F5-AC14, ARCHITECTURE §3.3).
     */
    @Query(value = "SELECT id FROM users WHERE id = :userId FOR UPDATE", nativeQuery = true)
    Long lockUser(@Param("userId") long userId);

    /** One tab of a shopper's history (O3), newest first through the pageable's sort. */
    Page<Order> findByUserIdAndStatusIn(long userId, Collection<OrderStatus> statuses, Pageable pageable);

    /** One order of one shopper, with its items (O4, O5); someone else's is empty, so a 404. */
    @EntityGraph(attributePaths = "items")
    Optional<Order> findWithItemsByIdAndUserId(long id, long userId);

    /** Any order with its items (admin R2, R3). */
    @EntityGraph(attributePaths = "items")
    Optional<Order> findWithItemsById(long id);
}
