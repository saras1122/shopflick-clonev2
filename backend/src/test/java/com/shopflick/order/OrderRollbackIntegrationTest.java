package com.shopflick.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.shopflick.cart.CartService;
import com.shopflick.mail.MailGateway;
import com.shopflick.mail.MailMessage;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

/** All or nothing, and mail only after commit: TC-ORD-16, TC-ORD-17. */
class OrderRollbackIntegrationTest extends OrderTestSupport {

    @MockitoSpyBean
    private CartService cartService;

    @MockitoSpyBean
    private MailGateway mail;

    @Test
    void aFailureAfterTakingStockRollsEverythingBack() { // TC-ORD-16, TC-ORD-17
        Shopper me = newShopper();
        long pods = product("Pods", "1299.00", 5, false);
        inCart(me, pods, 2);
        // The last step before commit fails: stock was already taken and the order written.
        doThrow(new IllegalStateException("injected failure")).when(cartService).clear(anyLong());

        assertThat(checkout(me)).hasStatus(500);
        assertThat(stock(pods)).isEqualTo(5);
        assertThat(count("orders")).isZero();
        assertThat(count("order_items")).isZero();
        assertThat(count("cart_items")).isEqualTo(1);
        verify(mail, never()).send(any());
    }

    @Test
    void aCommittedOrderSendsOneConfirmation() { // TC-ORD-17
        Shopper me = newShopper();
        placeOrder(me, product("Pods", "1299.00", 5, false));
        ArgumentCaptor<MailMessage> sent = ArgumentCaptor.forClass(MailMessage.class);
        verify(mail, times(1)).send(sent.capture());
        String number = jdbc.queryForObject("SELECT order_number FROM orders", String.class);
        assertThat(sent.getValue().subject()).contains(number);
        assertThat(sent.getValue().to()).isEqualTo("asha@example.com");
    }
}
