package com.shopflick.cart;

/**
 * "Buy again" for one order line, in plain Java (F15-AC2, F15-AC3). A line is added with
 * {@code min(requested, stock, 99)}, or skipped with a reason. When several reasons apply, the
 * first of UNAVAILABLE, OUT_OF_STOCK, ALREADY_IN_CART wins.
 */
public final class BuyAgainPolicy {

    /** The largest quantity one cart line may hold (the same bound as K3). */
    public static final int MAX_QUANTITY = 99;

    private BuyAgainPolicy() {
    }

    /** Either a quantity to add ({@code skip == null}) or the reason the line is skipped. */
    public record Decision(int quantity, BuyAgainSkipReason skip) {

        static Decision add(int quantity) {
            return new Decision(quantity, null);
        }

        static Decision skip(BuyAgainSkipReason reason) {
            return new Decision(0, reason);
        }

        public boolean added() {
            return skip == null;
        }
    }

    /**
     * @param requested the quantity on the order line (at least 1)
     * @param stock     the product's current stock
     * @param archived  true when the product is archived or gone
     * @param inCart    true when the product is already in the shopper's cart
     */
    public static Decision decide(int requested, int stock, boolean archived, boolean inCart) {
        if (archived) {
            return Decision.skip(BuyAgainSkipReason.UNAVAILABLE);
        }
        if (stock <= 0) {
            return Decision.skip(BuyAgainSkipReason.OUT_OF_STOCK);
        }
        if (inCart) {
            return Decision.skip(BuyAgainSkipReason.ALREADY_IN_CART);
        }
        return Decision.add(Math.min(Math.min(requested, stock), MAX_QUANTITY));
    }
}
