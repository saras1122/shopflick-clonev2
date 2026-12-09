package com.shopflick.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Logs email instead of sending it (Q3: no mail server in v2). The recipient is masked, so a log
 * line never carries a full address.
 */
@Component
public class LoggingMailGateway implements MailGateway {

    private static final Logger LOG = LoggerFactory.getLogger(LoggingMailGateway.class);

    @Override
    public void send(MailMessage message) {
        LOG.info("Mail (not sent, logged) to={} subject=\"{}\"\n{}", mask(message.to()), message.subject(), message.body());
    }

    /** {@code asha@example.com} → {@code a***@example.com}. */
    static String mask(String email) {
        int at = email.indexOf('@');
        if (at <= 0) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(at);
    }
}
