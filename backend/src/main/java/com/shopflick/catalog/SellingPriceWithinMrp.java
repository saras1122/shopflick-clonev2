package com.shopflick.catalog;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The selling price may not exceed the MRP (F8-AC2). Reported on the {@code sellingPrice} field. */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SellingPriceWithinMrp.Validator.class)
public @interface SellingPriceWithinMrp {

    String message() default "must not be more than the MRP";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<SellingPriceWithinMrp, ProductRequest> {
        @Override
        public boolean isValid(ProductRequest value, ConstraintValidatorContext context) {
            if (value == null || value.mrp() == null || value.sellingPrice() == null
                    || value.sellingPrice().compareTo(value.mrp()) <= 0) {
                return true;
            }
            context.disableDefaultConstraintViolation();
            context.buildConstraintViolationWithTemplate(context.getDefaultConstraintMessageTemplate())
                    .addPropertyNode("sellingPrice")
                    .addConstraintViolation();
            return false;
        }
    }
}
