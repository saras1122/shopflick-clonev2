package com.shopflick.catalog;

import java.util.Arrays;
import java.util.Optional;

/** The sort orders of the product list (F2-AC5). Ties are always broken by id, newest first. */
public enum ProductSort {
    NEWEST("newest", "createdAt", false),
    PRICE_ASC("price_asc", "sellingPrice", true),
    PRICE_DESC("price_desc", "sellingPrice", false);

    private final String param;
    private final String property;
    private final boolean ascending;

    ProductSort(String param, String property, boolean ascending) {
        this.param = param;
        this.property = property;
        this.ascending = ascending;
    }

    public static Optional<ProductSort> fromParam(String param) {
        return Arrays.stream(values()).filter(s -> s.param.equals(param)).findFirst();
    }

    public String param() {
        return param;
    }

    public String property() {
        return property;
    }

    public boolean ascending() {
        return ascending;
    }
}
