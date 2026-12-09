package com.shopflick.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.auth.RoleChangePolicy.Refusal;
import org.junit.jupiter.api.Test;

/** F7-AC5: TC-ADM-U-05 and TC-ADM-U-06 at the rule level. */
class RoleChangePolicyTest {

    @Test
    void nobodyChangesTheirOwnRole() {
        assertThat(RoleChangePolicy.check(1, 1, Role.ADMIN, Role.GENERAL, 5)).contains(Refusal.SELF_ROLE_CHANGE);
        assertThat(RoleChangePolicy.check(1, 1, Role.ADMIN, Role.ADMIN, 5)).contains(Refusal.SELF_ROLE_CHANGE);
    }

    @Test
    void theLastAdminCannotBeDemoted() {
        assertThat(RoleChangePolicy.check(1, 2, Role.ADMIN, Role.GENERAL, 1)).contains(Refusal.LAST_ADMIN);
        assertThat(RoleChangePolicy.check(1, 2, Role.ADMIN, Role.GENERAL, 2)).isEmpty();
    }

    @Test
    void promotionsAndNoChangesAreAllowed() {
        assertThat(RoleChangePolicy.check(1, 2, Role.GENERAL, Role.ADMIN, 1)).isEmpty();
        assertThat(RoleChangePolicy.check(1, 2, Role.GENERAL, Role.GENERAL, 1)).isEmpty();
        assertThat(RoleChangePolicy.check(1, 2, Role.ADMIN, Role.ADMIN, 1)).isEmpty();
    }
}
