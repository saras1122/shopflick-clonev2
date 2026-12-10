package com.shopflick.wishlist;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.shopflick.cart.CartDto;
import com.shopflick.cart.CartService;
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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InOrder;
import org.springframework.dao.DataIntegrityViolationException;

/** TC-WSH-12: WishlistService rules with mocked collaborators (cap, move orchestration, duplicate-key race). */
class WishlistServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-10T10:00:00Z");

    private final WishlistItemRepository items = mock(WishlistItemRepository.class);
    private final CatalogService catalog = mock(CatalogService.class);
    private final CartService cart = mock(CartService.class);
    private final WishlistService service = new WishlistService(items, catalog, cart, new MutableClock(NOW));

    private static Product product(long id) {
        Product p = mock(Product.class);
        when(p.getId()).thenReturn(id);
        return p;
    }

    private static void assertCode(Runnable call, ErrorCode code) {
        assertThatThrownBy(call::run).isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.code()).isEqualTo(code));
    }

    @Test
    void theHundredFirstSaveIsRefusedAndNothingIsInserted() {
        Product pods = product(7);
        when(catalog.requireActiveProduct(7)).thenReturn(pods);
        when(items.countByUserId(1L)).thenReturn((long) WishlistService.MAX_ITEMS);
        assertCode(() -> service.save(1, "7"), ErrorCode.WISHLIST_FULL);
        verify(items, never()).saveAndFlush(any());

        when(items.countByUserId(1L)).thenReturn(WishlistService.MAX_ITEMS - 1L);
        service.save(1, "7");
        verify(items).saveAndFlush(any(WishlistItem.class));
    }

    @Test
    void anAlreadySavedProductIsNotCountedOrInsertedAgain() {
        Product pods = product(7);
        when(catalog.requireActiveProduct(7)).thenReturn(pods);
        when(items.existsByUserIdAndProductId(1L, 7L)).thenReturn(true);
        when(items.countByUserId(1L)).thenReturn((long) WishlistService.MAX_ITEMS);
        assertThatCode(() -> service.save(1, "7")).doesNotThrowAnyException();
        verify(items, never()).saveAndFlush(any());
    }

    @Test
    void losingTheDuplicateKeyRaceIsTheIdempotentAnswer() {
        Product pods = product(7);
        when(catalog.requireActiveProduct(7)).thenReturn(pods);
        when(items.existsByUserIdAndProductId(1L, 7L)).thenReturn(false, true);
        when(items.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("UK_WISHLIST_ITEMS_USER_PRODUCT"));
        assertThatCode(() -> service.save(1, "7")).doesNotThrowAnyException();
    }

    @Test
    void anotherIntegrityFailureIsNotSwallowed() {
        Product pods = product(7);
        when(catalog.requireActiveProduct(7)).thenReturn(pods);
        when(items.existsByUserIdAndProductId(1L, 7L)).thenReturn(false, false);
        when(items.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("FK_WISHLIST_ITEMS_USER"));
        assertThatThrownBy(() -> service.save(1, "7")).isInstanceOf(DataIntegrityViolationException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"abc", "", "-1", "0", "1.5", "9999999999999999999"})
    void malformedIdsAreNotFoundWithoutTouchingTheDatabase(String id) {
        assertCode(() -> service.save(1, id), ErrorCode.NOT_FOUND);
        assertCode(() -> service.remove(1, id), ErrorCode.NOT_FOUND);
        assertCode(() -> service.moveToCart(1, id), ErrorCode.NOT_FOUND);
        verifyNoInteractions(items, catalog, cart);
    }

    @Test
    void moveAddsOneUnitThenRemovesTheItem() {
        Product pods = product(7);
        WishlistItem item = new WishlistItem(1L, pods, NOW);
        CartDto added = new CartDto(List.of(), 1, new BigDecimal("1299.00"));
        when(items.findByUserIdAndProductId(1L, 7L)).thenReturn(Optional.of(item));
        when(catalog.requireActiveProduct(7)).thenReturn(pods);
        when(cart.contains(1, 7)).thenReturn(false);
        when(cart.add(1, 7)).thenReturn(added);

        assertThat(service.moveToCart(1, "7")).isSameAs(added);
        InOrder order = inOrder(cart, items);
        order.verify(cart).contains(1, 7);
        order.verify(cart).add(1, 7);
        order.verify(items).delete(item);
    }

    @Test
    void moveOfAProductAlreadyInTheCartOnlyRemovesTheItem() {
        Product pods = product(7);
        WishlistItem item = new WishlistItem(1L, pods, NOW);
        CartDto current = new CartDto(List.of(), 2, new BigDecimal("2598.00"));
        when(items.findByUserIdAndProductId(1L, 7L)).thenReturn(Optional.of(item));
        when(catalog.requireActiveProduct(7)).thenReturn(pods);
        when(cart.contains(1, 7)).thenReturn(true);
        when(cart.cart(1)).thenReturn(current);

        assertThat(service.moveToCart(1, "7")).isSameAs(current);
        verify(cart, never()).add(1, 7);
        verify(items).delete(item);
    }

    @Test
    void aFailedAddLeavesTheItemInTheWishlist() {
        Product pods = product(7);
        WishlistItem item = new WishlistItem(1L, pods, NOW);
        when(items.findByUserIdAndProductId(1L, 7L)).thenReturn(Optional.of(item));
        when(catalog.requireActiveProduct(7)).thenReturn(pods);
        when(cart.add(1, 7)).thenThrow(new ApiException(ErrorCode.OUT_OF_STOCK, "This product is out of stock."));
        assertCode(() -> service.moveToCart(1, "7"), ErrorCode.OUT_OF_STOCK);
        verify(items, never()).delete(any());
    }

    @Test
    void someoneElsesOrAnUnsavedProductIsNotFound() {
        when(items.findByUserIdAndProductId(1L, 7L)).thenReturn(Optional.empty());
        assertCode(() -> service.remove(1, "7"), ErrorCode.NOT_FOUND);
        assertCode(() -> service.moveToCart(1, "7"), ErrorCode.NOT_FOUND);
        verify(items, never()).delete(any());
        verifyNoInteractions(cart);
    }
}
