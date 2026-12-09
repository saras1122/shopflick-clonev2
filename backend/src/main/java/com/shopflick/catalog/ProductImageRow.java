package com.shopflick.catalog;

import java.util.UUID;

/** One image of one product at its position, read in one batch for a page of products. */
public record ProductImageRow(Long productId, UUID imageId, Integer position) {
}
