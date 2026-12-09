package com.shopflick.order;

import com.shopflick.mail.MailGateway;
import com.shopflick.mail.MailMessage;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends the order confirmation (F5-AC13) only after the checkout transaction commits, so a rolled-back
 * order never produces one (ARCHITECTURE §3.3).
 */
@Component
public class OrderConfirmationListener {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH);

    private final MailGateway mail;

    public OrderConfirmationListener(MailGateway mail) {
        this.mail = mail;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPlaced(OrderPlacedEvent event) {
        mail.send(confirmation(event));
    }

    static MailMessage confirmation(OrderPlacedEvent event) {
        String body = """
                Hi %s,

                Thank you for shopping with ShopFlick. Your order %s is confirmed.
                Total: ₹%s
                Estimated delivery: %s
                """.formatted(event.fullName(), event.number(), event.total().toPlainString(),
                DATE.format(event.estimatedDelivery()));
        return new MailMessage(event.email(), "Your ShopFlick order " + event.number(), body);
    }
}
