package com.shopflick.mail;

import java.util.List;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Profile {@code e2e} only: {@code GET /api/test/mail?to=} lists captured mails, newest first. */
@RestController
@Profile("e2e")
class TestMailController {

    private final CapturingMailGateway gateway;

    TestMailController(CapturingMailGateway gateway) {
        this.gateway = gateway;
    }

    @GetMapping("/api/test/mail")
    List<MailMessage> mail(@RequestParam String to) {
        return gateway.sentTo(to);
    }
}
