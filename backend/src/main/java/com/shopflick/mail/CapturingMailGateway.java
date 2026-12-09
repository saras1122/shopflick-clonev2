package com.shopflick.mail;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Locale;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Profile {@code e2e} only: keeps the last mails in memory so Playwright can read a reset link
 * (TEST_STRATEGY §e2e), and still logs them through {@link LoggingMailGateway}.
 */
@Component
@Primary
@Profile("e2e")
public class CapturingMailGateway implements MailGateway {

    static final int KEEP = 200;

    private final LoggingMailGateway logging;
    private final Deque<MailMessage> messages = new ArrayDeque<>();

    public CapturingMailGateway(LoggingMailGateway logging) {
        this.logging = logging;
    }

    @Override
    public synchronized void send(MailMessage message) {
        logging.send(message);
        messages.addLast(message);
        while (messages.size() > KEEP) {
            messages.removeFirst();
        }
    }

    /** The mails sent to one address, newest first. */
    public synchronized List<MailMessage> sentTo(String email) {
        String wanted = email.trim().toLowerCase(Locale.ROOT);
        return messages.reversed().stream().filter(m -> m.to().equalsIgnoreCase(wanted)).toList();
    }
}
