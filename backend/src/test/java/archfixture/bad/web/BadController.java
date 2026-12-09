package archfixture.bad.web;

import archfixture.bad.data.BadEntity;
import archfixture.bad.data.BadEntityRepository;
import org.springframework.web.bind.annotation.RestController;

/** Breaks the rules on purpose: uses a repository from another package and returns an entity. */
@RestController
public class BadController {
    private final BadEntityRepository repository;

    public BadController(BadEntityRepository repository) {
        this.repository = repository;
    }

    public BadEntity get(BadEntity body) {
        return body;
    }

    public BadEntityRepository repository() {
        return repository;
    }
}
