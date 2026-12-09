package com.shopflick.order;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** Where an order goes (F5-AC4). Mobile and pincode are strings, so leading zeros survive. */
@Embeddable
public class Shipping {

    @Column(name = "ship_full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "ship_email", nullable = false, length = 254)
    private String email;

    @Column(name = "ship_mobile", nullable = false, length = 10)
    private String mobile;

    @Column(name = "ship_address", nullable = false, length = 500)
    private String address;

    @Column(name = "ship_pincode", nullable = false, length = 6)
    private String pincode;

    @Column(name = "ship_city", nullable = false, length = 100)
    private String city;

    protected Shipping() {
    }

    Shipping(String fullName, String email, String mobile, String address, String pincode, String city) {
        this.fullName = fullName;
        this.email = email;
        this.mobile = mobile;
        this.address = address;
        this.pincode = pincode;
        this.city = city;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getMobile() {
        return mobile;
    }

    public String getAddress() {
        return address;
    }

    public String getPincode() {
        return pincode;
    }

    public String getCity() {
        return city;
    }
}
