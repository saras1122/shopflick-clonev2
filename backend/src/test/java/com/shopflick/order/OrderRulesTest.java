package com.shopflick.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopflick.cart.CartItem;
import com.shopflick.cart.CartService;
import com.shopflick.catalog.CatalogService;
import com.shopflick.catalog.Product;
import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.config.AppProperties;
import com.shopflick.mail.MailGateway;
import com.shopflick.mail.MailMessage;
import com.shopflick.support.MutableClock;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;

/** TC-ORD-U-01…12: pricing, delivery, numbers, status rules, shortages and the confirmation. */
class OrderRulesTest {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private static PricingPolicy.Line line(String price, int quantity) {
        return new PricingPolicy.Line(new BigDecimal(price), quantity);
    }

    @Test
    void subtotalIsTheSumOfLineTotalsAtScaleTwo() { // TC-ORD-U-01
        PricingPolicy.Pricing pricing = PricingPolicy.price(List.of(line("1299", 2), line("0.105", 3)), BigDecimal.ZERO);
        assertThat(pricing.subtotal()).isEqualTo(new BigDecimal("2598.32")); // 0.105 × 3 = 0.315 → 0.32 (HALF_UP)
        assertThat(pricing.subtotal().scale()).isEqualTo(2);
        assertThat(pricing.itemCount()).isEqualTo(5);
        assertThat(PricingPolicy.lineTotal(new BigDecimal("0.125"), 1)).isEqualTo(new BigDecimal("0.13"));
    }

    @Test
    void feeComesFromConfigurationAndMayBeZero() { // TC-ORD-U-02, TC-ORD-U-03
        PricingPolicy.Pricing withFee = PricingPolicy.price(List.of(line("500.00", 1)), new BigDecimal("100"));
        assertThat(withFee.fee()).isEqualTo(new BigDecimal("100.00"));
        assertThat(withFee.total()).isEqualTo(new BigDecimal("600.00"));
        PricingPolicy.Pricing free = PricingPolicy.price(List.of(line("500.00", 1)), BigDecimal.ZERO);
        assertThat(free.fee()).isEqualTo(new BigDecimal("0.00"));
        assertThat(free.total()).isEqualTo(new BigDecimal("500.00"));
    }

    @Test
    void largeAmountsDoNotOverflow() { // TC-ORD-U-04
        PricingPolicy.Pricing pricing = PricingPolicy.price(List.of(line("9999999.99", 99), line("9999999.99", 99)),
                new BigDecimal("100"));
        assertThat(pricing.subtotal()).isEqualTo(new BigDecimal("1979999998.02"));
        assertThat(pricing.total()).isEqualTo(new BigDecimal("1980000098.02"));
    }

    @Test
    void moneyIsComparedByValue() { // TC-ORD-U-05
        assertThat(PricingPolicy.lineTotal(new BigDecimal("1299"), 1)).isEqualByComparingTo("1299.00");
        assertThat(PricingPolicy.lineTotal(new BigDecimal("1299"), 1)).isEqualTo(new BigDecimal("1299.00"));
    }

    @Test
    void deliveryDateUsesTheIndianDate() { // TC-ORD-U-06
        assertThat(DeliveryEstimator.estimate(Instant.parse("2026-12-09T18:29:00Z"), IST, 5)) // 23:59 IST
                .isEqualTo(LocalDate.parse("2026-12-14"));
        assertThat(DeliveryEstimator.estimate(Instant.parse("2026-12-09T18:31:00Z"), IST, 5)) // 00:01 IST
                .isEqualTo(LocalDate.parse("2026-12-15"));
    }

    @Test
    void orderNumbersCarryTheIndianYearAndSixDigits() { // TC-ORD-U-07
        assertThat(OrderNumberGenerator.format(Instant.parse("2026-12-09T10:00:00Z"), IST, 1)).isEqualTo("SF-2026-000001");
        // 31 Dec 2026, 18:31 UTC is already 1 Jan 2027 in India.
        assertThat(OrderNumberGenerator.format(Instant.parse("2026-12-31T18:31:00Z"), IST, 42)).isEqualTo("SF-2027-000042");
    }

    @Test
    void shoppersCanOnlyCancelPendingOrders() { // TC-ORD-U-08
        for (OrderStatus from : OrderStatus.values()) {
            for (OrderStatus to : OrderStatus.values()) {
                boolean allowed = from == OrderStatus.PENDING && to == OrderStatus.CANCELLED;
                assertThat(OrderStatusPolicy.canTransition(from, to, Actor.SHOPPER)).as("%s → %s", from, to)
                        .isEqualTo(allowed);
            }
        }
        assertThat(OrderStatusPolicy.shopperCanCancel(OrderStatus.PENDING)).isTrue();
        assertThat(OrderStatusPolicy.shopperCanCancel(OrderStatus.SHIPPED)).isFalse();
    }

    @Test
    void adminsMoveForwardWithSkipsAndCancelUntilShipped() { // TC-ORD-U-09, TC-ORD-U-10
        String[] allowed = {
            "PENDING>SHIPPED", "PENDING>IN_TRANSIT", "PENDING>DELIVERED", "PENDING>CANCELLED",
            "SHIPPED>IN_TRANSIT", "SHIPPED>DELIVERED", "SHIPPED>CANCELLED",
            "IN_TRANSIT>DELIVERED",
        };
        for (OrderStatus from : OrderStatus.values()) {
            for (OrderStatus to : OrderStatus.values()) {
                boolean expected = List.of(allowed).contains(from + ">" + to);
                assertThat(OrderStatusPolicy.canTransition(from, to, Actor.ADMIN)).as("%s → %s", from, to)
                        .isEqualTo(expected);
            }
        }
    }

    @ParameterizedTest
    @EnumSource(OrderStatus.class)
    void finalStatesAndTheSystemActorAllowNothing(OrderStatus to) { // TC-ORD-U-10
        for (Actor actor : Actor.values()) {
            assertThat(OrderStatusPolicy.canTransition(OrderStatus.DELIVERED, to, actor)).isFalse();
            assertThat(OrderStatusPolicy.canTransition(OrderStatus.CANCELLED, to, actor)).isFalse();
        }
        assertThat(OrderStatusPolicy.canTransition(OrderStatus.PENDING, to, Actor.SYSTEM)).isFalse();
    }

    @Test
    void theShortageListNamesEveryShortLine() { // TC-ORD-U-11
        OrderRepository orders = mock(OrderRepository.class);
        CartService cart = mock(CartService.class);
        CatalogService catalog = mock(CatalogService.class);
        ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
        AppProperties app = mock(AppProperties.class);
        when(app.businessZone()).thenReturn(IST);
        OrderService service = new OrderService(orders, mock(OrderItemRepository.class), cart, catalog,
                new OrderProperties(new BigDecimal("100"), "Tax", 5,
                        new OrderProperties.StoreContact(List.of(), "store@example.com", List.of())),
                app, new MutableClock(Instant.parse("2026-12-09T10:00:00Z")), events);

        CartItem a = cartLine(3L, "Pods", 2);
        CartItem b = cartLine(1L, "Speaker", 5);
        CartItem c = cartLine(2L, "Watch", 1);
        when(cart.linesForCheckout(9L)).thenReturn(List.of(a, b, c));
        when(catalog.takeStock(1L, 5, Instant.parse("2026-12-09T10:00:00Z"))).thenReturn(false);
        when(catalog.takeStock(2L, 1, Instant.parse("2026-12-09T10:00:00Z"))).thenReturn(true);
        when(catalog.takeStock(3L, 2, Instant.parse("2026-12-09T10:00:00Z"))).thenReturn(false);
        when(catalog.currentStock(1L)).thenReturn(4);
        when(catalog.currentStock(3L)).thenReturn(0);

        assertThatThrownBy(() -> service.placeOrder(9L, shipping()))
                .isInstanceOfSatisfying(ApiException.class, e -> {
                    assertThat(e.code()).isEqualTo(ErrorCode.INSUFFICIENT_STOCK);
                    assertThat(e.properties().get("lines")).isEqualTo(List.of(
                            Map.of("productId", 1L, "name", "Speaker", "requested", 5, "available", 4),
                            Map.of("productId", 3L, "name", "Pods", "requested", 2, "available", 0)));
                });
        verify(orders).lockUser(9L);
        verify(orders, never()).save(any());
        verify(cart, never()).clear(anyLong());
        verify(events, never()).publishEvent(any(Object.class));
    }

    @Test
    void anEmptyCartIsRefusedBeforeAnyStockIsTaken() { // TC-ORD-U-11 (guard order)
        CartService cart = mock(CartService.class);
        CatalogService catalog = mock(CatalogService.class);
        OrderService service = new OrderService(mock(OrderRepository.class), mock(OrderItemRepository.class), cart,
                catalog, new OrderProperties(BigDecimal.ONE, "Tax", 5,
                        new OrderProperties.StoreContact(List.of(), "store@example.com", List.of())),
                mock(AppProperties.class), new MutableClock(Instant.parse("2026-12-09T10:00:00Z")),
                mock(ApplicationEventPublisher.class));
        when(cart.linesForCheckout(9L)).thenReturn(List.of());
        assertThatThrownBy(() -> service.placeOrder(9L, shipping()))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.code()).isEqualTo(ErrorCode.CART_EMPTY));
        verify(catalog, never()).takeStock(anyLong(), anyInt(), any());
    }

    @Test
    void theConfirmationCarriesTheNumberAndTotal() { // TC-ORD-U-12
        MailGateway mail = mock(MailGateway.class);
        new OrderConfirmationListener(mail).onOrderPlaced(new OrderPlacedEvent(5L, "SF-2026-000005",
                "asha@example.com", "Asha", new BigDecimal("2698.00"), LocalDate.parse("2026-12-14")));
        ArgumentCaptor<MailMessage> sent = ArgumentCaptor.forClass(MailMessage.class);
        verify(mail).send(sent.capture());
        assertThat(sent.getValue().to()).isEqualTo("asha@example.com");
        assertThat(sent.getValue().subject()).contains("SF-2026-000005");
        assertThat(sent.getValue().body()).contains("Hi Asha", "SF-2026-000005", "₹2698.00", "14 December 2026");
    }

    private static CartItem cartLine(long productId, String name, int quantity) {
        Product product = mock(Product.class);
        when(product.getId()).thenReturn(productId);
        when(product.getName()).thenReturn(name);
        CartItem item = mock(CartItem.class);
        when(item.getProduct()).thenReturn(product);
        when(item.getQuantity()).thenReturn(quantity);
        return item;
    }

    private static ShippingRequest shipping() {
        return new ShippingRequest("Asha", "asha@example.com", "9876543210", "1 MG Road", "560001", "Bengaluru");
    }
}
