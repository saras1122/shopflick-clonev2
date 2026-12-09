package com.shopflick.catalog;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    /** The product list (C2), with each product's category in the same statement. */
    @Override
    @EntityGraph(attributePaths = "category")
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    /** One product with its category and every image id (C3). */
    @EntityGraph(attributePaths = {"category", "imageIds"})
    Optional<Product> findWithImagesById(Long id);

    /** Active products of one category except {@code excludedId} (C4). */
    @EntityGraph(attributePaths = "category")
    List<Product> findByCategoryIdAndArchivedFalseAndIdNot(Long categoryId, Long excludedId, Sort sort, Limit limit);

    /** The thumbnail of each listed product, in one statement instead of one per product. */
    @Query("""
            SELECT new com.shopflick.catalog.FirstImage(p.id, i)
              FROM Product p JOIN p.imageIds i
             WHERE INDEX(i) = 0 AND p.id IN :ids""")
    List<FirstImage> findFirstImages(@Param("ids") Collection<Long> ids);

    /** Every image of each listed product, in display order (admin list, P1). */
    @Query("""
            SELECT new com.shopflick.catalog.ProductImageRow(p.id, i, INDEX(i))
              FROM Product p JOIN p.imageIds i
             WHERE p.id IN :ids
             ORDER BY p.id, INDEX(i)""")
    List<ProductImageRow> findImageRows(@Param("ids") Collection<Long> ids);

    /**
     * Takes {@code quantity} units in one conditional statement (F5-AC7): 1 row when the product is active
     * and has enough stock, 0 otherwise. Two buyers racing for the last unit cannot both get it.
     */
    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE Product p SET p.stock = p.stock - :quantity, p.version = p.version + 1, p.updatedAt = :now
             WHERE p.id = :id AND p.stock >= :quantity AND p.archived = false""")
    int takeStock(@Param("id") long id, @Param("quantity") int quantity, @Param("now") Instant now);

    /** Puts units back, e.g. when an order is cancelled (F6-AC6). */
    @Modifying(flushAutomatically = true)
    @Query("""
            UPDATE Product p SET p.stock = p.stock + :quantity, p.version = p.version + 1, p.updatedAt = :now
             WHERE p.id = :id""")
    int returnStock(@Param("id") long id, @Param("quantity") int quantity, @Param("now") Instant now);

    /** The committed stock now, read past any entity already loaded in this transaction. */
    @Query("SELECT p.stock FROM Product p WHERE p.id = :id")
    int currentStock(@Param("id") long id);
}
