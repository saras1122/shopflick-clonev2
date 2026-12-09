package com.shopflick.catalog;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * A product as admins see it (P1–P6): the product page fields plus {@code archived}, the
 * {@code version} to send back on P4, and {@code updatedAt}.
 */
public record AdminProductDto(long id, String name, String brand, CategoryRef category, BigDecimal mrp,
        BigDecimal sellingPrice, boolean inStock, int stock, String imageUrl, String description,
        List<ProductImageDto> images, Instant createdAt, boolean archived, long version, Instant updatedAt) {

    public AdminProductDto {
        images = List.copyOf(images);
    }
}
