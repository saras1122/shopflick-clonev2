package com.shopflick.auth;

import com.shopflick.mail.MailGateway;
import com.shopflick.mail.MailMessage;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/** Sends the reset link only after the token is committed (F11-AC2). */
@Component
public class PasswordResetMailListener {

    private final MailGateway mail;

    public PasswordResetMailListener(MailGateway mail) {
        this.mail = mail;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onRequested(PasswordResetRequested event) {
        mail.send(message(event));
    }

    static MailMessage message(PasswordResetRequested event) {
        String body = """
                Hi %s,

                Someone asked to reset the password of your ShopFlick account. To choose a new password, open:
                %s

                The link works once, for 30 minutes. If you did not ask, ignore this email; your password stays the same.
                """.formatted(event.name(), event.link());
        return new MailMessage(event.email(), "Reset your ShopFlick password", body);
    }
}
