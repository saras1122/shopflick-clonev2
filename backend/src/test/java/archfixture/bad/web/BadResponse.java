package archfixture.bad.web;

import archfixture.bad.data.BadEntity;

/** Breaks the rules on purpose: a DTO that carries an entity. */
public record BadResponse(BadEntity entity) {
}
