package com.shopflick.catalog;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** The product page (C3): the summary fields plus description, every image in order, and createdAt. */
public record ProductDetailDto(long id, String name, String brand, CategoryRef category, BigDecimal mrp,
        BigDecimal sellingPrice, boolean inStock, int stock, String imageUrl, String description,
        List<ProductImageDto> images, Instant createdAt) {

    public ProductDetailDto {
        images = List.copyOf(images);
    }
}
