package com.shopflick.order;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    /** The items of a page of orders in one statement, for the cards' first two items (F6-AC3). */
    @Query("SELECT i FROM OrderItem i JOIN FETCH i.order o WHERE o.id IN :orderIds ORDER BY i.id")
    List<OrderItem> findByOrderIds(@Param("orderIds") Collection<Long> orderIds);
}
