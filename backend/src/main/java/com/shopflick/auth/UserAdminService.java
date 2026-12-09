package com.shopflick.auth;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.common.LikeEscaper;
import com.shopflick.common.PageResponse;
import java.time.Clock;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** U1–U2: admins list users and change their role (F7). The admin controller calls this. */
@Service
@Transactional(readOnly = true)
public class UserAdminService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 50;
    public static final int MAX_QUERY_LENGTH = 100;

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));

    private final UserRepository users;
    private final Clock clock;

    public UserAdminService(UserRepository users, Clock clock) {
        this.users = users;
        this.clock = clock;
    }

    /** U1: newest first; {@code q} matches part of the name or the email, ignoring case (F7-AC6). */
    public PageResponse<UserDto> list(String q, int page, int size) {
        String text = q == null ? "" : q.strip();
        Pageable pageable = PageRequest.of(page, size, NEWEST_FIRST);
        Page<User> result = text.isEmpty() ? users.findAll(pageable)
                : users.search(LikeEscaper.contains(text), pageable);
        return PageResponse.of(result, AuthService::toDto);
    }

    /** Name and email of each user, read in one query (admin order list, R1). Unknown ids are left out. */
    public Map<Long, UserDto> contacts(Collection<Long> ids) {
        return users.findAllById(ids).stream().collect(Collectors.toMap(User::getId, AuthService::toDto));
    }

    /** U2: refuses a change to your own role and the demotion of the last admin (F7-AC5). */
    @Transactional
    public UserDto changeRole(long actorId, long targetId, Role role) {
        long admins = users.lockAdmins().size();
        User target = users.findById(targetId).orElseThrow(() -> ApiException.notFound("User"));
        RoleChangePolicy.check(actorId, targetId, target.getRole(), role, admins).ifPresent(refusal -> {
            throw switch (refusal) {
                case SELF_ROLE_CHANGE -> ApiException.conflict(ErrorCode.SELF_ROLE_CHANGE,
                        "You cannot change your own role.");
                case LAST_ADMIN -> ApiException.conflict(ErrorCode.LAST_ADMIN,
                        "This is the only admin. Make someone else an admin first.");
            };
        });
        if (target.getRole() != role) {
            target.changeRole(role, clock.instant());
            users.flush();
        }
        return AuthService.toDto(target);
    }
}
