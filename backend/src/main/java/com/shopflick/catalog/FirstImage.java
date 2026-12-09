package com.shopflick.catalog;

import java.util.UUID;

/** A product's thumbnail (the image at position 0), read in one batch for a page of products. */
public record FirstImage(Long productId, UUID imageId) {
}
