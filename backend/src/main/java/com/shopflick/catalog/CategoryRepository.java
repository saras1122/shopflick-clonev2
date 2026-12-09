package com.shopflick.catalog;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findBySlug(String slug);

    List<Category> findBySlugIn(Collection<String> slugs);

    /**
     * Every category with its active product count and the first image of its newest active product,
     * in display order: one statement (TC-CAT-02; v1 ran one query per category). Columns: slug,
     * label, product count, image id.
     */
    @Query(nativeQuery = true, value = """
            SELECT c.slug, c.label,
                   (SELECT COUNT(*) FROM products p
                     WHERE p.category_id = c.id AND p.archived = FALSE) AS product_count,
                   (SELECT pi.image_id FROM products p2
                      JOIN product_images pi ON pi.product_id = p2.id
                     WHERE p2.category_id = c.id AND p2.archived = FALSE
                     ORDER BY p2.created_at DESC, p2.id DESC, pi.position
                     FETCH FIRST 1 ROWS ONLY) AS image_id
              FROM categories c
             ORDER BY c.sort_order""")
    List<Object[]> findTiles();
}
