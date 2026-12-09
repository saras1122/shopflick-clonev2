package com.shopflick.catalog;

import java.math.BigDecimal;

/** A product card (API_SPEC §1.3). Prices are rupees with two decimals. */
public record ProductSummaryDto(long id, String name, String brand, CategoryRef category, BigDecimal mrp,
        BigDecimal sellingPrice, boolean inStock, int stock, String imageUrl) {
}
