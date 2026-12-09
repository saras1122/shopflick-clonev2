package com.shopflick.auth;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.common.FieldViolation;
import java.time.Clock;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Registration, sign-in and the current user (F1). */
@Service
public class AuthService {

    static final String BAD_CREDENTIALS = "Email or password is incorrect";

    /** Signed in: the user for the response body and the token for the cookie. */
    public record LoginResult(UserDto user, String token) {
        @Override
        public String toString() {
            return "LoginResult[user=" + user + ", token=***]";
        }
    }

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttempts;
    private final JwtService jwtService;
    private final Clock clock;
    /** Compared against when the email is unknown, so both failures take the same time. */
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, LoginAttemptService loginAttempts,
            JwtService jwtService, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.loginAttempts = loginAttempts;
        this.jwtService = jwtService;
        this.clock = clock;
        this.dummyHash = passwordEncoder.encode("timing-equaliser-not-a-password");
    }

    /** A2: new users are always GENERAL (F1-AC6); a duplicate email is 409 (F1-AC4). */
    @Transactional
    public UserDto register(RegisterRequest request) {
        if (users.existsByEmail(request.email())) {
            throw emailTaken();
        }
        User user = new User(request.name(), request.email(), passwordEncoder.encode(request.password()),
                Role.GENERAL, clock.instant());
        // saveAndFlush so a race on uk_users_email surfaces here and maps to EMAIL_TAKEN.
        return toDto(users.saveAndFlush(user));
    }

    /** A3: one message for unknown email and wrong password (F1-AC8); lockout (F1-AC10). */
    @Transactional(readOnly = true)
    public LoginResult login(LoginRequest request) {
        loginAttempts.checkAllowed(request.email());
        User user = users.findByEmail(request.email()).orElse(null);
        boolean matches = passwordEncoder.matches(request.password(), user != null ? user.getPasswordHash() : dummyHash);
        if (user == null || !matches) {
            loginAttempts.recordFailure(request.email());
            throw new ApiException(ErrorCode.BAD_CREDENTIALS, BAD_CREDENTIALS);
        }
        loginAttempts.recordSuccess(request.email());
        return new LoginResult(toDto(user), jwtService.issue(user.getId()));
    }

    /** A5. */
    @Transactional(readOnly = true)
    public UserDto me(SessionUser session) {
        return users.findById(session.id())
                .map(AuthService::toDto)
                .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED, "Please sign in to continue."));
    }

    /** The one place a user becomes a DTO: DTOs never reference entities (ArchUnit). */
    static UserDto toDto(User user) {
        return new UserDto(user.getId(), user.getName(), user.getEmail(), user.getRole(), user.getCreatedAt());
    }

    static ApiException emailTaken() {
        return new ApiException(ErrorCode.EMAIL_TAKEN, "An account with this email already exists")
                .with("errors", List.of(new FieldViolation("email", "An account with this email already exists")));
    }
}
