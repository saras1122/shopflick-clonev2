package com.shopflick.order;

import com.shopflick.auth.SessionUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** O1 (F5-AC1…3). */
@RestController
public class CheckoutController {

    private final OrderService orders;

    public CheckoutController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping("/api/checkout/preview")
    public CheckoutPreviewDto preview(@AuthenticationPrincipal SessionUser user) {
        return orders.preview(user.id());
    }
}
