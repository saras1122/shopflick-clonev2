package com.shopflick.catalog;

import java.math.BigDecimal;
import java.util.List;

/**
 * The product list query (C2), already bounds-checked by the controller. Category slugs, the sort
 * name and the order of the price bounds are checked by {@link CatalogService}. Price bounds are
 * rupees as {@link BigDecimal}; {@code null} means "no bound" (F14-AC1).
 */
public record ProductQuery(List<String> categories, String q, String sort, int page, int size,
        BigDecimal minPrice, BigDecimal maxPrice, boolean inStock) {

    public ProductQuery {
        categories = categories == null ? List.of() : List.copyOf(categories);
        q = q == null ? "" : q.strip();
    }

    /** The query without price or stock filters, as before F14. */
    public ProductQuery(List<String> categories, String q, String sort, int page, int size) {
        this(categories, q, sort, page, size, null, null, false);
    }

    /** True unless both bounds are set and the minimum is above the maximum (F14-AC4). Compares values, not scales. */
    public boolean hasValidPriceRange() {
        return minPrice == null || maxPrice == null || minPrice.compareTo(maxPrice) <= 0;
    }
}
