package com.shopflick.order;

/** Shipping details as stored on an order (API_SPEC §1.3). */
public record ShippingDto(String fullName, String email, String mobile, String address, String pincode, String city) {
}
