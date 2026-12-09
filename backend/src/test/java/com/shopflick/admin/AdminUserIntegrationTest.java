package com.shopflick.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import com.shopflick.auth.UserAdminService;
import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** U1–U2 (F7-AC4…6): TC-ADM-U-02…07. */
class AdminUserIntegrationTest extends AdminTestSupport {

    @Autowired
    private UserAdminService userAdmin;

    private MvcTestResult changeRole(Cookie session, long id, String body) {
        return mvc.patch().uri("/api/admin/users/" + id + "/role").with(xsrf()).cookie(session)
                .contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    @Test
    void listsTwentyNewestFirst() { // TC-ADM-U-02
        Admin admin = newAdmin();
        long[] ids = new long[22];
        for (int i = 0; i < ids.length; i++) {
            clock.advance(Duration.ofMinutes(1));
            ids[i] = namedUser("Shopper " + i, "shopper" + i + "@example.com", Role.GENERAL).getId();
        }
        long newest = ids[21];
        assertThat(mvc.get().uri("/api/admin/users").cookie(admin.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(23))
                .hasPathSatisfying("$.size", v -> v.assertThat().isEqualTo(20))
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(20))
                .hasPathSatisfying("$.items[0].id", v -> v.assertThat().isEqualTo((int) newest))
                .hasPathSatisfying("$.items[0].name", v -> v.assertThat().isEqualTo("Shopper 21"));
        assertThat(mvc.get().uri("/api/admin/users?page=1").cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(3));
    }

    @Test
    void searchesNameAndEmailIgnoringCase() { // TC-ADM-U-02
        Admin admin = newAdmin();
        namedUser("Priya Sharma", "priya@shop.in", Role.GENERAL);
        namedUser("Rahul Verma", "rv@sharma.dev", Role.GENERAL);
        namedUser("Asha Rao", "asha@example.com", Role.GENERAL);
        namedUser("100% Real", "real@example.com", Role.GENERAL);
        assertThat(mvc.get().uri("/api/admin/users?q=SHARMA").cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(2));
        assertThat(mvc.get().uri("/api/admin/users?q= asha@ ").cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.items[0].name", v -> v.assertThat().isEqualTo("Asha Rao"))
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(1));
        assertThat(mvc.get().uri("/api/admin/users").param("q", "%").cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(1));
    }

    @Test
    void neverReturnsPasswordHashes() { // TC-ADM-U-03
        Admin admin = newAdmin();
        String body = body(mvc.get().uri("/api/admin/users").cookie(admin.session()).exchange());
        assertThat(body).doesNotContain("password", "$2a$", "$2b$", "$argon");
        assertThat(body).contains("\"role\":\"ADMIN\"", "\"createdAt\"");
    }

    @Test
    void aPromotionAppliesOnTheNextRequest() { // TC-ADM-U-04
        Admin admin = newAdmin();
        User user = createUser(Role.GENERAL);
        Cookie session = sessionFor(user);
        assertThat(mvc.get().uri("/api/admin/users").cookie(session)).hasStatus(403);

        assertThat(changeRole(admin.session(), user.getId(), "{\"role\":\"ADMIN\"}")).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.id", v -> v.assertThat().isEqualTo(user.getId().intValue()))
                .hasPathSatisfying("$.role", v -> v.assertThat().isEqualTo("ADMIN"));
        assertThat(mvc.get().uri("/api/admin/users").cookie(session)).hasStatusOk();

        assertThat(changeRole(admin.session(), user.getId(), "{\"role\":\"GENERAL\"}")).hasStatusOk();
        assertThat(mvc.get().uri("/api/admin/users").cookie(session)).hasStatus(403);
    }

    @Test
    void adminsCannotChangeTheirOwnRole() { // TC-ADM-U-05
        Admin admin = newAdmin();
        newAdmin();
        assertThat(changeRole(admin.session(), admin.id(), "{\"role\":\"GENERAL\"}")).hasStatus(409).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("SELF_ROLE_CHANGE"));
        assertThat(userRepository.findById(admin.id()).orElseThrow().getRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void theLastAdminStays() { // TC-ADM-U-06
        Admin first = newAdmin();
        Admin second = newAdmin();
        assertThat(changeRole(first.session(), second.id(), "{\"role\":\"GENERAL\"}")).hasStatusOk();
        // The second admin's request was authorised before the demotion committed (see AdminConcurrencyTest).
        assertThatThrownBy(() -> userAdmin.changeRole(second.id(), first.id(), Role.GENERAL))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.code()).isEqualTo(ErrorCode.LAST_ADMIN));
        assertThat(userRepository.findById(first.id()).orElseThrow().getRole()).isEqualTo(Role.ADMIN);
    }

    @Test
    void badRolesAndUnknownUsers() { // TC-ADM-U-07
        Admin admin = newAdmin();
        User user = createUser(Role.GENERAL);
        assertThat(changeRole(admin.session(), user.getId(), "{\"role\":\"SUPER\"}")).hasStatus(400);
        assertThat(changeRole(admin.session(), user.getId(), "{}")).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("role"));
        assertThat(changeRole(admin.session(), 999_999, "{\"role\":\"ADMIN\"}")).hasStatus(404);
        assertThat(mvc.get().uri("/api/admin/users?size=0").cookie(admin.session())).hasStatus(400);
        assertThat(mvc.get().uri("/api/admin/users?size=51").cookie(admin.session())).hasStatus(400);
        assertThat(mvc.get().uri("/api/admin/users?page=-1").cookie(admin.session())).hasStatus(400);
    }

    @Test
    void roleChangesNeedTheCsrfToken() {
        Admin admin = newAdmin();
        User user = createUser(Role.GENERAL);
        assertThat(mvc.patch().uri("/api/admin/users/" + user.getId() + "/role").cookie(admin.session())
                .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"ADMIN\"}")).hasStatus(403);
    }
}
