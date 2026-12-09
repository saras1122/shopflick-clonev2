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
import java.util.Optional;
import org.junit.jupiter.api.Test;

/** TC-CART-13: CartService rules with mocked collaborators, and the pure totals. */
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

    private static void assertCode(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.code()).isEqualTo(code));
    }
}
