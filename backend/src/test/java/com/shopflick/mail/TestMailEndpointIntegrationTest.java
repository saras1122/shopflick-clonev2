package com.shopflick.mail;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.ActiveProfiles;

/** Profile {@code e2e}: Playwright reads captured mail at {@code GET /api/test/mail} (TC-PWD-14 support). */
@ActiveProfiles("e2e")
class TestMailEndpointIntegrationTest extends IntegrationTest {

    @Autowired
    private MailGateway mail;

    @Test
    void capturesMailAndListsItNewestFirstForOneAddress() {
        assertThat(mail).isInstanceOf(CapturingMailGateway.class);
        mail.send(new MailMessage("asha@example.com", "First", "one"));
        mail.send(new MailMessage("ravi@example.com", "Other", "two"));
        mail.send(new MailMessage("asha@example.com", "Second", "three"));
        assertThat(mvc.get().uri("/api/test/mail").param("to", " ASHA@example.com")).hasStatusOk().bodyJson()
                .extractingPath("$[*].subject").asArray().containsExactly("Second", "First");
    }

    @Test
    void onlyReadsAreAllowed() {
        assertThat(mvc.post().uri("/api/test/mail").with(xsrf()).param("to", "asha@example.com")).hasStatus(403);
    }

    @Test
    void keepsOnlyTheLatestMails() {
        CapturingMailGateway gateway = new CapturingMailGateway(new LoggingMailGateway(false));
        for (int i = 0; i <= CapturingMailGateway.KEEP; i++) {
            gateway.send(new MailMessage("bulk@example.com", "Mail " + i, "body"));
        }
        assertThat(gateway.sentTo("bulk@example.com")).hasSize(CapturingMailGateway.KEEP)
                .first().extracting(MailMessage::subject).isEqualTo("Mail " + CapturingMailGateway.KEEP);
    }
}
