package com.shopflick;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchRule;
import java.util.Arrays;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

/** TC-F0-08 (F0-AC8): the production code follows the rules, and each rule catches a bad fixture. */
class ArchitectureTest {

    private static final JavaClasses PRODUCTION = new ClassFileImporter()
            .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
            .importPackages("com.shopflick");

    private static final JavaClasses BAD_FIXTURES = new ClassFileImporter().importPackages("archfixture.bad");

    static Stream<ArchRule> rules() {
        return Arrays.stream(ArchRules.ALL);
    }

    @ParameterizedTest
    @MethodSource("rules")
    void productionCodeFollowsTheRule(ArchRule rule) {
        rule.check(PRODUCTION);
    }

    @ParameterizedTest
    @MethodSource("rules")
    void ruleDetectsTheBadFixture(ArchRule rule) {
        assertThatThrownBy(() -> rule.check(BAD_FIXTURES)).isInstanceOf(AssertionError.class);
    }

    @Test
    void productionCodeIsImported() {
        org.assertj.core.api.Assertions.assertThat(PRODUCTION.contain(ShopflickApplication.class)).isTrue();
        org.assertj.core.api.Assertions.assertThat(PRODUCTION.containPackage("archfixture.bad")).isFalse();
    }
}
