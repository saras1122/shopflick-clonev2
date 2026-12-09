package com.shopflick.catalog;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * P3/P4 body (API_SPEC §6.2). Only these fields bind: an {@code id}, {@code archived} or
 * {@code createdAt} in the JSON is ignored (TC-ADM-P-07). {@code stock} is a decimal so that
 * {@code 1.5} is rejected instead of being cut to 1. {@code version} is required on P4.
 */
@SellingPriceWithinMrp
public record ProductRequest(
        @NotBlank @Size(max = 200) String name,
        @NotBlank @Size(max = 100) String brand,
        @NotBlank String categorySlug,
        @NotNull @Size(min = 1, max = 8) List<@NotNull UUID> imageIds,
        @NotNull @DecimalMin("0.00") @DecimalMax("9999999.99") @Digits(integer = 7, fraction = 2) BigDecimal mrp,
        @NotNull @DecimalMin("0.00") @DecimalMax("9999999.99") @Digits(integer = 7, fraction = 2)
                BigDecimal sellingPrice,
        @NotNull @DecimalMin("0") @DecimalMax("1000000") @Digits(integer = 7, fraction = 0) BigDecimal stock,
        @Size(max = 4000) String description,
        Long version) {

    public ProductRequest {
        name = name == null ? null : name.strip();
        brand = brand == null ? null : brand.strip();
        categorySlug = categorySlug == null ? null : categorySlug.strip();
        description = description == null || description.isBlank() ? null : description.strip();
        imageIds = imageIds == null ? null : Collections.unmodifiableList(new ArrayList<>(imageIds));
    }
}
