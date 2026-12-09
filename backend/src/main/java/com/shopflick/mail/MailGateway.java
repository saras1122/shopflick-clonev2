package com.shopflick.mail;

/** The way out for email (ARCHITECTURE §2, Q3). The default implementation only logs. */
public interface MailGateway {

    void send(MailMessage message);
}
