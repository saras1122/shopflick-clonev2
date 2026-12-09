package com.shopflick.catalog;

/** A category tile (C1): {@code imageUrl} is the newest active product's first image, or null. */
public record CategoryDto(String slug, String label, long productCount, String imageUrl) {
}
