package com.shopflick.admin;

import com.shopflick.auth.SessionUser;
import com.shopflick.auth.UserAdminService;
import com.shopflick.auth.UserDto;
import com.shopflick.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** U1–U2 (F7). {@code /api/admin/**} needs the ADMIN role (SecurityConfig). */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserAdminService users;

    public AdminUserController(UserAdminService users) {
        this.users = users;
    }

    @GetMapping
    public PageResponse<UserDto> list(
            @RequestParam(required = false) @Size(max = UserAdminService.MAX_QUERY_LENGTH) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "" + UserAdminService.DEFAULT_PAGE_SIZE) @Min(1)
                    @Max(UserAdminService.MAX_PAGE_SIZE) int size) {
        return users.list(q, page, size);
    }

    @PatchMapping("/{id}/role")
    public UserDto changeRole(@AuthenticationPrincipal SessionUser admin, @PathVariable long id,
            @Valid @RequestBody RoleChangeRequest request) {
        return users.changeRole(admin.id(), id, request.role());
    }
}
