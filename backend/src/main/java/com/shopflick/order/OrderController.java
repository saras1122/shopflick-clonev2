package com.shopflick.order;

import com.shopflick.auth.SessionUser;
import com.shopflick.cart.BuyAgainResultDto;
import com.shopflick.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** O2–O6: the signed-in shopper's own orders (F5, F6). */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @PostMapping
    public ResponseEntity<OrderDetailDto> place(@AuthenticationPrincipal SessionUser user,
            @Valid @RequestBody PlaceOrderRequest request) {
        OrderDetailDto order = orders.placeOrder(user.id(), request.shipping());
        return ResponseEntity.created(URI.create("/api/orders/" + order.id())).body(order);
    }

    @GetMapping
    public PageResponse<OrderSummaryDto> list(@AuthenticationPrincipal SessionUser user,
            @RequestParam(defaultValue = "open") String tab,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "" + OrderService.DEFAULT_PAGE_SIZE) @Min(1)
                    @Max(OrderService.MAX_PAGE_SIZE) int size) {
        return orders.list(user.id(), tab, page, size);
    }

    @GetMapping("/{id}")
    public OrderDetailDto detail(@AuthenticationPrincipal SessionUser user, @PathVariable long id) {
        return orders.detail(user.id(), id);
    }

    @PostMapping("/{id}/cancel")
    public OrderDetailDto cancel(@AuthenticationPrincipal SessionUser user, @PathVariable long id) {
        return orders.cancel(user.id(), id);
    }

    /** O6 (F15): no body, so the client sends no price, quantity or stock. */
    @PostMapping("/{id}/buy-again")
    public BuyAgainResultDto buyAgain(@AuthenticationPrincipal SessionUser user, @PathVariable long id) {
        return orders.buyAgain(user.id(), id);
    }
}
