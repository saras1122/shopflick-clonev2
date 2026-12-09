package archfixture.bad.web;

import org.springframework.util.Assert;

/** Breaks the rules on purpose: a policy that depends on Spring. */
public class BadPricingPolicy {
    public int price(int value) {
        Assert.isTrue(value >= 0, "negative");
        return value;
    }
}
