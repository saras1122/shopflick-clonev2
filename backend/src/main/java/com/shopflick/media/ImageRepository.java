package com.shopflick.media;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ImageRepository extends JpaRepository<Image, UUID> {

    /** Ids (as text) of images created before {@code cutoff} that no product and no order item uses (T6.07). */
    @Query(nativeQuery = true, value = """
            SELECT CAST(i.id AS VARCHAR) FROM images i
             WHERE i.created_at < :cutoff
               AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.image_id = i.id)
               AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.image_id = i.id)""")
    List<String> findUnusedIds(@Param("cutoff") Instant cutoff);

    /**
     * Deletes the image row only if it is still unused, checked in the same statement, so an admin
     * saving a product with this image at the same moment never loses it.
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(nativeQuery = true, value = """
            DELETE FROM images
             WHERE id = :id
               AND NOT EXISTS (SELECT 1 FROM product_images pi WHERE pi.image_id = :id)
               AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.image_id = :id)""")
    int deleteIfUnused(@Param("id") UUID id);
}
