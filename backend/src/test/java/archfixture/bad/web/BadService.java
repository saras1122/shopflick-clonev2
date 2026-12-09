package archfixture.bad.web;

import java.time.Instant;
import org.springframework.stereotype.Service;

/** Breaks the rules on purpose: depends on a controller and reads the system clock. */
@Service
public class BadService {
    private final BadController controller;

    public BadService(BadController controller) {
        this.controller = controller;
    }

    public Instant now() {
        return controller == null ? null : Instant.now();
    }
}
