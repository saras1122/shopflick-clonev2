package com.shopflick;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.methods;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.base.DescribedPredicate;
import com.tngtech.archunit.core.domain.Dependency;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaMethod;
import com.tngtech.archunit.core.domain.JavaType;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import jakarta.persistence.Entity;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.stream.Stream;
import org.springframework.data.repository.Repository;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.RestController;

/**
 * The layering rules of ARCHITECTURE §3.1 / governing principles §2.2 (F0-AC8). They are
 * written against annotations and names, not packages, so the same rules also run against
 * the deliberately bad fixtures in {@code archfixture}.
 */
public final class ArchRules {

    private ArchRules() {
    }

    static final DescribedPredicate<JavaClass> REPOSITORIES =
            JavaClass.Predicates.assignableTo(Repository.class).as("Spring Data repositories");

    static final DescribedPredicate<JavaClass> ENTITIES =
            DescribedPredicate.describe("JPA entities", c -> c.isAnnotatedWith(Entity.class));

    public static final ArchRule CONTROLLERS_USE_SERVICES_NOT_REPOSITORIES_OR_ENTITIES = noClasses()
            .that().areAnnotatedWith(RestController.class)
            .should().dependOnClassesThat(REPOSITORIES)
            .orShould().dependOnClassesThat(ENTITIES)
            .because("controllers talk to services and exchange DTO records")
            .allowEmptyShould(true);

    public static final ArchRule CONTROLLER_METHODS_NEVER_EXPOSE_ENTITIES = methods()
            .that().areDeclaredInClassesThat().areAnnotatedWith(RestController.class)
            .should(neverExposeEntities())
            .because("entities are never returned from or bound to HTTP")
            .allowEmptyShould(true);

    public static final ArchRule SERVICES_DO_NOT_DEPEND_ON_CONTROLLERS = noClasses()
            .that().areAnnotatedWith(Service.class)
            .should().dependOnClassesThat().areAnnotatedWith(RestController.class)
            .allowEmptyShould(true);

    public static final ArchRule DTOS_DO_NOT_REFERENCE_ENTITIES = noClasses()
            .that().haveSimpleNameEndingWith("Dto")
            .or().haveSimpleNameEndingWith("Request")
            .or().haveSimpleNameEndingWith("Response")
            .should().dependOnClassesThat(ENTITIES)
            .allowEmptyShould(true);

    public static final ArchRule REPOSITORIES_STAY_IN_THEIR_FEATURE = classes()
            .that(REPOSITORIES)
            .should(onlyBeUsedFromTheirOwnPackage())
            .because("other features (and admin) go through the owning feature's service")
            .allowEmptyShould(true);

    public static final ArchRule POLICIES_ARE_PURE_JAVA = noClasses()
            .that().haveSimpleNameEndingWith("Policy")
            .or().haveSimpleName("BucketFiller")
            .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "jakarta.persistence..")
            .because("pure rules are plain Java and trivially unit-testable")
            .allowEmptyShould(true);

    public static final ArchRule TIME_COMES_FROM_THE_INJECTED_CLOCK = noClasses()
            .should().callMethod(Instant.class, "now")
            .orShould().callMethod(LocalDate.class, "now")
            .orShould().callMethod(LocalDateTime.class, "now")
            .orShould().callMethod(OffsetDateTime.class, "now")
            .orShould().callMethod(ZonedDateTime.class, "now")
            .orShould().callMethod(System.class, "currentTimeMillis")
            .because("tests control time through the Clock bean")
            .allowEmptyShould(true);

    public static final ArchRule[] ALL = {
        CONTROLLERS_USE_SERVICES_NOT_REPOSITORIES_OR_ENTITIES,
        CONTROLLER_METHODS_NEVER_EXPOSE_ENTITIES,
        SERVICES_DO_NOT_DEPEND_ON_CONTROLLERS,
        DTOS_DO_NOT_REFERENCE_ENTITIES,
        REPOSITORIES_STAY_IN_THEIR_FEATURE,
        POLICIES_ARE_PURE_JAVA,
        TIME_COMES_FROM_THE_INJECTED_CLOCK,
    };

    private static ArchCondition<JavaMethod> neverExposeEntities() {
        return new ArchCondition<>("not return or accept JPA entities") {
            @Override
            public void check(JavaMethod method, ConditionEvents events) {
                Stream.concat(Stream.of(method.getReturnType()), method.getParameterTypes().stream())
                        .map(JavaType::getAllInvolvedRawTypes)
                        .flatMap(java.util.Set::stream)
                        .filter(ENTITIES)
                        .forEach(entity -> events.add(SimpleConditionEvent.violated(method,
                                method.getFullName() + " exposes entity " + entity.getName())));
            }
        };
    }

    private static ArchCondition<JavaClass> onlyBeUsedFromTheirOwnPackage() {
        return new ArchCondition<>("only be used from their own package") {
            @Override
            public void check(JavaClass repository, ConditionEvents events) {
                for (Dependency dependency : repository.getDirectDependenciesToSelf()) {
                    JavaClass origin = dependency.getOriginClass();
                    if (!origin.getPackageName().equals(repository.getPackageName())) {
                        events.add(SimpleConditionEvent.violated(dependency, dependency.getDescription()));
                    }
                }
            }
        };
    }
}
