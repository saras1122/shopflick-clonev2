package com.shopflick.auth;

import java.time.temporal.ChronoUnit;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Turns a valid token into the signed-in user, loading the user on every request so role changes
 * and password changes apply at once (F1-AC11). A token for a deleted user, or one issued before
 * the last password change, is rejected.
 */
@Component
public class SessionUserConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserRepository users;

    public SessionUserConverter(UserRepository users) {
        this.users = users;
    }

    @Override
    @Transactional(readOnly = true)
    public AbstractAuthenticationToken convert(Jwt jwt) {
        long id;
        try {
            id = Long.parseLong(jwt.getSubject());
        } catch (NumberFormatException e) {
            throw new InvalidBearerTokenException("Invalid subject");
        }
        User user = users.findById(id).orElseThrow(() -> new InvalidBearerTokenException("Unknown user"));
        // iat has second precision, so compare at second precision.
        if (jwt.getIssuedAt().isBefore(user.getPasswordChangedAt().truncatedTo(ChronoUnit.SECONDS))) {
            throw new InvalidBearerTokenException("Token issued before the last password change");
        }
        return new SessionAuthentication(new SessionUser(user.getId(), user.getEmail(), user.getRole()));
    }
}
