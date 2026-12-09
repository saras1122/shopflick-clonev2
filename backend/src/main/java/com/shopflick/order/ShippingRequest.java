package com.shopflick.order;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * The shipping form (F5-AC4, API_SPEC §5). Every value is trimmed before it is validated. Mobile and
 * pincode stay strings, so {@code 0987654321} keeps its leading zero.
 */
public record ShippingRequest(
        @NotBlank @Size(max = 100) String fullName,
        @NotBlank @Email @Size(max = 254) String email,
        @NotNull @Pattern(regexp = "^[0-9]{10}$", message = "must be a 10-digit mobile number") String mobile,
        @NotBlank @Size(max = 500) String address,
        @NotNull @Pattern(regexp = "^[1-9][0-9]{5}$", message = "must be a 6-digit pincode") String pincode,
        @NotBlank @Size(max = 100) String city) {

    public ShippingRequest {
        fullName = trim(fullName);
        email = trim(email);
        mobile = trim(mobile);
        address = trim(address);
        pincode = trim(pincode);
        city = trim(city);
    }

    private static String trim(String value) {
        return value == null ? null : value.strip();
    }
}
