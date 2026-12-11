package com.shopflick.cart;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopflick.catalog.CatalogService;
import com.shopflick.catalog.Product;
import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.support.MutableClock;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

/** TC-CART-13: CartService rules with mocked collaborators, and the pure totals. TC-ORD-37: BuyAgainPolicy. */
class CartRulesTest {

    private final CartItemRepository items = mock(CartItemRepository.class);
    private final CatalogService catalog = mock(CatalogService.class);
    private final CartService service = new CartService(items, catalog, new MutableClock(Instant.parse("2026-12-09T10:00:00Z")));

    private static Product product(int stock) {
        Product p = mock(Product.class);
        when(p.getStock()).thenReturn(stock);
        when(p.getId()).thenReturn(7L);
        return p;
    }

    @Test
    void addChecksStockThenDuplicates() {
        // Build each mock before stubbing with it: stubbing inside when(...) is unfinished stubbing.
        Product soldOut = product(0);
        Product inStock = product(3);
        when(catalog.requireActiveProduct(7)).thenReturn(soldOut);
        assertCode(() -> service.add(1, 7), ErrorCode.OUT_OF_STOCK);

        when(catalog.requireActiveProduct(7)).thenReturn(inStock);
        when(items.existsByUserIdAndProductId(1L, 7L)).thenReturn(true);
        assertCode(() -> service.add(1, 7), ErrorCode.CART_ITEM_EXISTS);
        verify(items, never()).saveAndFlush(any());
    }

    @Test
    void foreignOrUnknownLinesAreNotFound() {
        when(items.findByIdAndUserId(5L, 1L)).thenReturn(Optional.empty());
        assertCode(() -> service.updateQuantity(1, 5, 2), ErrorCode.NOT_FOUND);
        assertCode(() -> service.remove(1, 5), ErrorCode.NOT_FOUND);
    }

    @Test
    void totalsAreComputedOnTheServer() {
        CartTotals.Line a = new CartTotals.Line(new BigDecimal("1299.00"), 3, 5, false);
        CartTotals.Line b = new CartTotals.Line(new BigDecimal("0.10"), 3, 2, false);
        CartTotals.Line c = new CartTotals.Line(new BigDecimal("10.00"), 1, 9, true);
        assertThat(a.lineTotal()).isEqualByComparingTo("3897.00");
        assertThat(a.available()).isTrue();
        assertThat(b.available()).isFalse();
        assertThat(b.availableStock()).isEqualTo(2);
        assertThat(c.available()).isFalse();
        assertThat(c.availableStock()).isZero();
        assertThat(CartTotals.totalQuantity(List.of(a, b, c))).isEqualTo(7);
        assertThat(CartTotals.subtotal(List.of(a, b, c))).isEqualByComparingTo("3907.30");
        assertThat(CartTotals.subtotal(List.of()).toPlainString()).isEqualTo("0.00");
    }

    @Test
    void buyAgainPolicySkipsWithAReasonAndCapsTheQuantity() { // TC-ORD-37 (F15-AC2, F15-AC3)
        assertThat(BuyAgainPolicy.decide(2, 10, true, false).skip()).isEqualTo(BuyAgainSkipReason.UNAVAILABLE);
        assertThat(BuyAgainPolicy.decide(2, 0, false, false).skip()).isEqualTo(BuyAgainSkipReason.OUT_OF_STOCK);
        assertThat(BuyAgainPolicy.decide(2, -1, false, false).skip()).isEqualTo(BuyAgainSkipReason.OUT_OF_STOCK);
        assertThat(BuyAgainPolicy.decide(2, 10, false, true).skip()).isEqualTo(BuyAgainSkipReason.ALREADY_IN_CART);
        // The first reason wins: archived before sold out before already in the cart.
        assertThat(BuyAgainPolicy.decide(2, 0, true, true).skip()).isEqualTo(BuyAgainSkipReason.UNAVAILABLE);
        assertThat(BuyAgainPolicy.decide(2, 0, false, true).skip()).isEqualTo(BuyAgainSkipReason.OUT_OF_STOCK);

        BuyAgainPolicy.Decision whole = BuyAgainPolicy.decide(3, 10, false, false);
        assertThat(whole.added()).isTrue();
        assertThat(whole.quantity()).isEqualTo(3);
        assertThat(whole.skip()).isNull();
        assertThat(BuyAgainPolicy.decide(5, 2, false, false).quantity()).isEqualTo(2); // capped at stock
        assertThat(BuyAgainPolicy.decide(150, 500, false, false).quantity()).isEqualTo(BuyAgainPolicy.MAX_QUANTITY);
        assertThat(BuyAgainPolicy.decide(99, 99, false, false).quantity()).isEqualTo(99);
        assertThat(BuyAgainPolicy.decide(2, 0, false, false).added()).isFalse();
    }

    @Test
    void buyAgainTurnsARaceOnTheUniqueKeyIntoCartItemExists() { // TC-ORD-37 (F15-AC4)
        Product pods = product(5);
        when(pods.isArchived()).thenReturn(false);
        when(items.findCart(1L)).thenReturn(List.of());
        when(catalog.productsById(Set.of(7L))).thenReturn(Map.of(7L, pods));
        when(items.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("uk_cart_items_user_product"));
        assertCode(() -> service.addAll(1, List.of(new BuyAgainLine(7, "Pods", 1))), ErrorCode.CART_ITEM_EXISTS);
    }

    @Test
    void buyAgainTreatsAMissingProductAsUnavailable() { // TC-ORD-37 (F15-AC3)
        when(items.findCart(1L)).thenReturn(List.of());
        when(catalog.productsById(Set.of(7L))).thenReturn(Map.of());
        when(catalog.summaries(any())).thenReturn(Map.of());
        BuyAgainResultDto result = service.addAll(1, List.of(new BuyAgainLine(7, "Pods", 1)));
        assertThat(result.added()).isEmpty();
        assertThat(result.skipped()).containsExactly(
                new BuyAgainSkippedDto(7, "Pods", 1, BuyAgainSkipReason.UNAVAILABLE));
        verify(items, never()).saveAndFlush(any());
    }

    private static void assertCode(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.code()).isEqualTo(code));
    }
}
