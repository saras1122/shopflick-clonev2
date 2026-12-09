package com.shopflick.mail;

/** One plain-text email. */
public record MailMessage(String to, String subject, String body) {
}
