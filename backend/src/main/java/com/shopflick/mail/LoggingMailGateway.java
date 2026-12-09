package com.shopflick.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Logs email instead of sending it (Q3: no mail server in v2). Everything goes to the {@code MAIL}
 * logger only, so reset links never land in another log; bodies are logged only while
 * {@code shopflick.mail.log-body} is on. The recipient is masked, so a log line never carries a full address.
 */
@Component
public class LoggingMailGateway implements MailGateway {

    private static final Logger LOG = LoggerFactory.getLogger("MAIL");

    private final boolean logBody;

    public LoggingMailGateway(@Value("${shopflick.mail.log-body:true}") boolean logBody) {
        this.logBody = logBody;
    }

    @Override
    public void send(MailMessage message) {
        if (logBody) {
            LOG.info("Mail (not sent, logged) to={} subject=\"{}\"\n{}", mask(message.to()), message.subject(), message.body());
        } else {
            LOG.info("Mail (not sent, logged) to={} subject=\"{}\" (body not logged)", mask(message.to()), message.subject());
        }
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
