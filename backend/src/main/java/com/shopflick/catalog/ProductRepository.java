package com.shopflick.catalog;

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
}
