package com.shopflick.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/**
 * Checkout settings ({@code shopflick.order.*}, Q5): the flat fee and its label, the delivery estimate,
 * and the store contact shown on the checkout page (F5-AC1…3). The contact defaults are v1's.
 */
@Validated
@ConfigurationProperties(prefix = "shopflick.order")
public record OrderProperties(
        @NotNull @DecimalMin("0") @DefaultValue("100") BigDecimal flatFee,
        @NotBlank @DefaultValue("Tax") String feeLabel,
        @Min(0) @DefaultValue("5") int deliveryDays,
        @Valid @NotNull @DefaultValue StoreContact storeContact) {

    public record StoreContact(
            @NotNull @DefaultValue({"795 Fake Ave, Door 6", "Wonderland, CA 94107, USA"}) List<String> address,
            @NotBlank @DefaultValue("info@yourdomain.com") String email,
            @NotNull @DefaultValue({"+440 875369208", "+440 353363114"}) List<String> phones) {

        public StoreContact {
            address = List.copyOf(address);
            phones = List.copyOf(phones);
        }
    }
}
