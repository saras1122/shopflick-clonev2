package com.shopflick.catalog;

import java.util.List;

/**
 * The product list query (C2), already bounds-checked by the controller. Category slugs and the
 * sort name are checked by {@link CatalogService}.
 */
public record ProductQuery(List<String> categories, String q, String sort, int page, int size) {

    public ProductQuery {
        categories = categories == null ? List.of() : List.copyOf(categories);
        q = q == null ? "" : q.strip();
    }
}
