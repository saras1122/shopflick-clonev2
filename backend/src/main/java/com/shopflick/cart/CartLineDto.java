package com.shopflick.cart;

import com.shopflick.catalog.ProductSummaryDto;
import java.math.BigDecimal;

public record CartLineDto(long id, ProductSummaryDto product, BigDecimal unitPrice, int quantity, BigDecimal lineTotal,
        boolean available, int availableStock) {
}
