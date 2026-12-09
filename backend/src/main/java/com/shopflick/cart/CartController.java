package com.shopflick.cart;

import com.shopflick.auth.SessionUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** K1–K4 (API_SPEC §4). Signed-in users only; the security config returns 401 for guests. */
@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cart;

    public CartController(CartService cart) {
        this.cart = cart;
    }

    @GetMapping
    public CartDto get(@AuthenticationPrincipal SessionUser user) {
        return cart.cart(user.id());
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.CREATED)
    public CartDto add(@AuthenticationPrincipal SessionUser user, @Valid @RequestBody AddToCartRequest request) {
        return cart.add(user.id(), request.productId());
    }

    @PatchMapping("/items/{itemId}")
    public CartDto update(@AuthenticationPrincipal SessionUser user, @PathVariable long itemId,
            @Valid @RequestBody UpdateCartItemRequest request) {
        return cart.updateQuantity(user.id(), itemId, request.quantity());
    }

    @DeleteMapping("/items/{itemId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal SessionUser user, @PathVariable long itemId) {
        cart.remove(user.id(), itemId);
    }
}
