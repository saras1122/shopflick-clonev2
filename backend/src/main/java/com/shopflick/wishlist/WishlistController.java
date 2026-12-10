package com.shopflick.wishlist;

import com.shopflick.auth.SessionUser;
import com.shopflick.cart.CartDto;
import com.shopflick.common.PageResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * W1–W5 (API_SPEC §4a). Signed-in users only; the security config returns 401 for guests. The owner is always the
 * session user, and the product id is a string so a malformed one is a 404, like an unknown one.
 */
@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlist;

    public WishlistController(WishlistService wishlist) {
        this.wishlist = wishlist;
    }

    @GetMapping
    public PageResponse<WishlistItemDto> list(@AuthenticationPrincipal SessionUser user,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "" + WishlistService.DEFAULT_PAGE_SIZE) @Min(1)
                    @Max(WishlistService.MAX_PAGE_SIZE) int size) {
        return wishlist.list(user.id(), page, size);
    }

    @GetMapping("/ids")
    public WishlistIdsDto ids(@AuthenticationPrincipal SessionUser user) {
        return wishlist.ids(user.id());
    }

    @PutMapping("/items/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@AuthenticationPrincipal SessionUser user, @PathVariable String productId) {
        wishlist.save(user.id(), productId);
    }

    @DeleteMapping("/items/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal SessionUser user, @PathVariable String productId) {
        wishlist.remove(user.id(), productId);
    }

    @PostMapping("/items/{productId}/move-to-cart")
    public CartDto moveToCart(@AuthenticationPrincipal SessionUser user, @PathVariable String productId) {
        return wishlist.moveToCart(user.id(), productId);
    }
}
