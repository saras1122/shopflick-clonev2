package com.shopflick.order;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Order money (F5-AC1, F5-AC12): every amount is a BigDecimal with scale 2, rounded HALF_UP, and
 * computed here only. Pure Java.
 */
public final class PricingPolicy {

    private PricingPolicy() {
    }

    public record Line(BigDecimal unitPrice, int quantity) {
    }

    public record Pricing(int itemCount, BigDecimal subtotal, BigDecimal fee, BigDecimal total) {
    }

    public static BigDecimal lineTotal(BigDecimal unitPrice, int quantity) {
        return money(unitPrice.multiply(BigDecimal.valueOf(quantity)));
    }

    /** Item count is the total quantity (v1's "Total Items"); total = subtotal + fee. */
    public static Pricing price(List<Line> lines, BigDecimal fee) {
        int itemCount = lines.stream().mapToInt(Line::quantity).sum();
        BigDecimal subtotal = money(lines.stream()
                .map(l -> lineTotal(l.unitPrice(), l.quantity()))
                .reduce(BigDecimal.ZERO, BigDecimal::add));
        BigDecimal flatFee = money(fee);
        return new Pricing(itemCount, subtotal, flatFee, money(subtotal.add(flatFee)));
    }

    static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
