package com.shopflick.cart;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/** Cart arithmetic and availability, in plain Java (F4-AC9, F4-AC14). The server is the only source of totals. */
public final class CartTotals {

    private CartTotals() {
    }

    public record Line(BigDecimal unitPrice, int quantity, int stock, boolean archived) {

        public BigDecimal lineTotal() {
            return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
        }

        /** The quantity the shopper could buy now: 0 when archived. */
        public int availableStock() {
            return archived ? 0 : stock;
        }

        public boolean available() {
            return !archived && stock >= quantity;
        }
    }

    public static int totalQuantity(List<Line> lines) {
        return lines.stream().mapToInt(Line::quantity).sum();
    }

    public static BigDecimal subtotal(List<Line> lines) {
        return lines.stream().map(Line::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
    }
}
