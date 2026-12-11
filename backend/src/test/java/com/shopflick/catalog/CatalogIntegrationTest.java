package com.shopflick.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.auth.Role;
import jakarta.persistence.EntityManagerFactory;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** C1–C4 (F2, F14): TC-CAT-01…15, 25…29. Every endpoint is public; archived products are hidden from non-admins. */
class CatalogIntegrationTest extends CatalogTest {

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private MvcTestResult list(String... params) {
        var request = mvc.get().uri("/api/products");
        for (int i = 0; i < params.length; i += 2) {
            request = request.param(params[i], params[i + 1]);
        }
        return request.exchange();
    }

    private List<String> names(MvcTestResult result) {
        assertThat(result).hasStatusOk();
        return com.jayway.jsonpath.JsonPath.read(bodyOf(result), "$.items[*].name");
    }

    private static String bodyOf(MvcTestResult result) {
        try {
            return result.getResponse().getContentAsString();
        } catch (java.io.UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }

    // ---------------------------------------------------------------- C1

    @Test
    void categoriesComeInDisplayOrderWithActiveCountsAndTheNewestImage() { // TC-CAT-01
        product("Old pods").category("airpodes").save();
        Product newest = product("New pods").category("airpodes").images(2).save();
        product("Hidden pods").category("airpodes").archived().save();
        product("Shoe").category("shoes").save();

        assertThat(mvc.get().uri("/api/categories")).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.length()", v -> v.assertThat().isEqualTo(13))
                .hasPathSatisfying("$[*].slug", v -> v.assertThat().asArray().containsExactly(
                        "airpodes", "camera", "earphones", "mobiles", "mouse", "printers", "processor",
                        "refrigerator", "speakers", "trimmers", "televisions", "watches", "shoes"))
                .hasPathSatisfying("$[0].label", v -> v.assertThat().isEqualTo("Airpodes"))
                .hasPathSatisfying("$[0].productCount", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$[0].imageUrl", v -> v.assertThat()
                        .isEqualTo("/api/images/" + newest.getImageIds().getFirst()))
                .hasPathSatisfying("$[1].productCount", v -> v.assertThat().isEqualTo(0))
                .hasPathSatisfying("$[1].imageUrl", v -> v.assertThat().isNull())
                .hasPathSatisfying("$[12].productCount", v -> v.assertThat().isEqualTo(1));
    }

    @Test
    void categoriesTakeOneSqlStatement() { // TC-CAT-02
        for (String slug : List.of("airpodes", "camera", "mobiles", "shoes")) {
            product(slug + " 1").category(slug).save();
            product(slug + " 2").category(slug).images(2).save();
        }
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.clear();
        assertThat(mvc.get().uri("/api/categories")).hasStatusOk();
        assertThat(statistics.getPrepareStatementCount()).isEqualTo(1);
    }

    // ---------------------------------------------------------------- C2

    @Test
    void defaultListIsActiveNewestFirstInPagesOf24() { // TC-CAT-03
        for (int i = 1; i <= 25; i++) {
            product("P" + i).save();
        }
        product("Archived").archived().save();

        assertThat(list()).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items.length()", v -> v.assertThat().isEqualTo(24))
                .hasPathSatisfying("$.items[0].name", v -> v.assertThat().isEqualTo("P25"))
                .hasPathSatisfying("$.page", v -> v.assertThat().isEqualTo(0))
                .hasPathSatisfying("$.size", v -> v.assertThat().isEqualTo(24))
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(25))
                .hasPathSatisfying("$.totalPages", v -> v.assertThat().isEqualTo(2));
        assertThat(names(list("page", "1"))).containsExactly("P1");
    }

    @Test
    void productSummaryHasTheCardFields() {
        Product p = product("boAt Airdopes 141").brand("boAt").price("1299.00").mrp("4490.00").stock(0).images(3).save();

        MvcTestResult result = list();
        assertThat(result).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].id", v -> v.assertThat().isEqualTo(p.getId().intValue()))
                .hasPathSatisfying("$.items[0].brand", v -> v.assertThat().isEqualTo("boAt"))
                .hasPathSatisfying("$.items[0].category.slug", v -> v.assertThat().isEqualTo("airpodes"))
                .hasPathSatisfying("$.items[0].category.label", v -> v.assertThat().isEqualTo("Airpodes"))
                .hasPathSatisfying("$.items[0].inStock", v -> v.assertThat().isEqualTo(false))
                .hasPathSatisfying("$.items[0].stock", v -> v.assertThat().isEqualTo(0))
                .hasPathSatisfying("$.items[0].imageUrl", v -> v.assertThat()
                        .isEqualTo("/api/images/" + p.getImageIds().getFirst()));
        // Money is a JSON number with two decimals (API_SPEC §1).
        assertThat(bodyOf(result)).contains("\"mrp\":4490.00", "\"sellingPrice\":1299.00");
    }

    @Test
    void categoryFilterTakesOneOrSeveralSlugs() { // TC-CAT-04
        product("Pods").category("airpodes").save();
        product("Cam").category("camera").save();
        product("Shoe").category("shoes").save();

        assertThat(names(list("category", "camera"))).containsExactly("Cam");
        assertThat(names(mvc.get().uri("/api/products").param("category", "camera", "shoes").exchange()))
                .containsExactly("Shoe", "Cam");
        assertThat(names(list("category", "camera,shoes"))).containsExactly("Shoe", "Cam");
    }

    @Test
    void sortsByPriceOrNewestWithTiesByIdNewestFirst() { // TC-CAT-05
        Instant same = clock.instant().minusSeconds(3600);
        Product a = product("A").price("500.00").createdAt(same).save();
        Product b = product("B").price("100.00").createdAt(same).save();
        Product c = product("C").price("500.00").createdAt(same.minusSeconds(60)).save();

        assertThat(names(list("sort", "price_asc"))).containsExactly("B", "C", "A");
        assertThat(names(list("sort", "price_desc"))).containsExactly("C", "A", "B");
        assertThat(names(list("sort", "newest"))).containsExactly("B", "A", "C");
        assertThat(List.of(a.getId(), b.getId(), c.getId())).isSorted();
    }

    @Test
    void searchMatchesNameSubstringsIgnoringCase() { // TC-CAT-06
        product("boAt AIRdopes 141").save();
        product("Rockerz 255").category("earphones").save();

        assertThat(names(list("q", "airdo"))).containsExactly("boAt AIRdopes 141");
        assertThat(names(list("q", "ROCKERZ"))).containsExactly("Rockerz 255");
    }

    @Test
    void searchMatchesTheCategorySlugAndLabel() { // TC-CAT-07
        product("Bravia 55").category("televisions").save();
        product("Galaxy").category("mobiles").save();

        assertThat(names(list("q", "TELEVISION"))).containsExactly("Bravia 55");
        assertThat(names(list("q", "mobil"))).containsExactly("Galaxy");
    }

    @Test
    void wildcardsInTheSearchAreLiteral() { // TC-CAT-08
        product("50% off pods").save();
        product("pods_pro").save();
        product("back\\slash").save();
        product("plain pods").save();

        assertThat(names(list("q", "%"))).containsExactly("50% off pods");
        assertThat(names(list("q", "_"))).containsExactly("pods_pro");
        assertThat(names(list("q", "\\"))).containsExactly("back\\slash");
        assertThat(names(list("q", "("))).isEmpty();
        assertThat(names(list("q", "[a-z]+.*"))).isEmpty();
    }

    @Test
    void emptySearchReturnsEveryActiveProduct() { // TC-CAT-09
        product("One").save();
        product("Two").save();
        product("Gone").archived().save();

        assertThat(names(list("q", ""))).containsExactly("Two", "One");
        assertThat(names(list("q", "   "))).containsExactly("Two", "One");
    }

    @Test
    void searchAndCategoryAreCombined() { // TC-CAT-10
        product("Pro pods").category("airpodes").save();
        product("Pro cam").category("camera").save();
        product("Basic cam").category("camera").save();

        assertThat(names(list("q", "pro", "category", "camera"))).containsExactly("Pro cam");
    }

    @ParameterizedTest(name = "{0}={1}")
    @CsvSource({
        "size, 101, size",
        "size, 0, size",
        "page, -1, page",
        "page, abc, page",
        "sort, cheapest, sort",
        "category, laptops, category",
    })
    void outOfRangeOrUnknownParametersAre400(String param, String value, String field) { // TC-CAT-11
        assertThat(list(param, value)).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo(field));
    }

    @Test
    void overlongSearchIs400AndTheLimitIsAccepted() {
        assertThat(list("q", "x".repeat(101))).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("q"));
        assertThat(list("q", "x".repeat(100))).hasStatusOk();
        assertThat(list("size", "100")).hasStatusOk();
    }

    @Test
    void archivedProductsAreHiddenEverywhere() { // TC-CAT-12
        Product active = product("Active pods").save();
        product("Archived pods").archived().save();

        assertThat(names(list())).containsExactly("Active pods");
        assertThat(names(list("q", "pods"))).containsExactly("Active pods");
        assertThat(names(list("category", "airpodes"))).containsExactly("Active pods");
        assertThat(mvc.get().uri("/api/categories")).bodyJson()
                .hasPathSatisfying("$[0].productCount", v -> v.assertThat().isEqualTo(1));
        assertThat(mvc.get().uri("/api/products/{id}/recommendations", active.getId())).bodyJson()
                .hasPathSatisfying("$.length()", v -> v.assertThat().isEqualTo(0));
    }

    // ---------------------------------------------------------------- C2 price and stock filters (F14)

    @Test
    void priceBoundsAreInclusiveAndEitherCanBeLeftOut() { // TC-CAT-25
        product("Cheap").price("499.99").save();
        product("Edge low").price("500.00").save();
        product("Middle").price("1250.50").save();
        product("Edge high").price("2000.00").save();
        product("Dear").price("2000.01").save();

        assertThat(names(list("minPrice", "500", "maxPrice", "2000.00", "sort", "price_asc")))
                .containsExactly("Edge low", "Middle", "Edge high");
        assertThat(names(list("minPrice", "500.00", "sort", "price_asc")))
                .containsExactly("Edge low", "Middle", "Edge high", "Dear");
        assertThat(names(list("maxPrice", "499.99"))).containsExactly("Cheap");
        assertThat(names(list("minPrice", "1250.5", "maxPrice", "1250.50"))).containsExactly("Middle");
        assertThat(names(list("minPrice", "0", "maxPrice", "9999999999.99"))).hasSize(5);
        assertThat(names(list("minPrice", "", "maxPrice", ""))).hasSize(5);
    }

    @Test
    void inStockOnlyHidesSoldOutProducts() { // TC-CAT-26
        product("Sold out").stock(0).save();
        product("Last one").stock(1).save();

        assertThat(names(list("inStock", "true"))).containsExactly("Last one");
        assertThat(names(list("inStock", "false"))).containsExactly("Last one", "Sold out");
        assertThat(names(list())).containsExactly("Last one", "Sold out");
    }

    @Test
    void priceAndStockAreCombinedWithCategoryTextAndSort() { // TC-CAT-27
        product("Pro pods cheap").category("airpodes").price("300.00").save();
        product("Pro pods mid").category("airpodes").price("800.00").save();
        product("Pro pods gone").category("airpodes").price("700.00").stock(0).save();
        product("Pro pods dear").category("airpodes").price("5000.00").save();
        product("Pro cam").category("camera").price("900.00").save();
        product("Basic cam").category("camera").price("600.00").save();
        product("Pro shoe").category("shoes").price("650.00").save();

        MvcTestResult result = list("q", "pro", "category", "airpodes,camera", "minPrice", "500",
                "maxPrice", "1000", "inStock", "true", "sort", "price_asc", "size", "1");
        assertThat(result).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[*].name", v -> v.assertThat().asArray().containsExactly("Pro pods mid"))
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(2))
                .hasPathSatisfying("$.totalPages", v -> v.assertThat().isEqualTo(2));
        assertThat(names(list("q", "pro", "category", "airpodes,camera", "minPrice", "500", "maxPrice", "1000",
                "inStock", "true", "sort", "price_desc"))).containsExactly("Pro cam", "Pro pods mid");
    }

    @ParameterizedTest(name = "{0}={1}")
    @CsvSource({
        "minPrice, -1, minPrice",
        "minPrice, abc, minPrice",
        "minPrice, 1.234, minPrice",
        "minPrice, 10000000000, minPrice",
        "maxPrice, -0.01, maxPrice",
        "maxPrice, abc, maxPrice",
        "maxPrice, 1.234, maxPrice",
        "maxPrice, 10000000000, maxPrice",
        "maxPrice, NaN, maxPrice",
        "inStock, yes, inStock",
        "inStock, 1, inStock",
        "inStock, TRUE, inStock",
    })
    void badPriceOrStockFiltersAre400WithTheField(String param, String value, String field) { // TC-CAT-28
        assertThat(list(param, value)).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo(field));
    }

    @Test
    void minAboveMaxIs400OnMaxPrice() { // TC-CAT-28
        assertThat(list("minPrice", "2000", "maxPrice", "1999.99")).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("maxPrice"));
        assertThat(list("minPrice", "500.00", "maxPrice", "500")).hasStatusOk();
    }

    @Test
    void filtersStayPublicAndArchivedProductsStayHidden() { // TC-CAT-29
        product("Active").price("800.00").save();
        product("Archived").price("800.00").archived().save();

        assertThat(names(list("minPrice", "500", "maxPrice", "1000", "inStock", "true"))).containsExactly("Active");
        assertThat(mvc.get().uri("/api/products").param("minPrice", "500").param("inStock", "true").cookie(shopper()))
                .hasStatusOk();
    }

    // ---------------------------------------------------------------- C3

    @Test
    void productPageHasOrderedImagesAndTheDescription() { // TC-CAT-13
        Product p = product("Airdopes").images(3).description("Line one\n<b>two</b>").save();
        List<UUID> images = p.getImageIds();

        assertThat(mvc.get().uri("/api/products/{id}", p.getId())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.name", v -> v.assertThat().isEqualTo("Airdopes"))
                .hasPathSatisfying("$.description", v -> v.assertThat().isEqualTo("Line one\n<b>two</b>"))
                .hasPathSatisfying("$.images[*].id", v -> v.assertThat().asArray().containsExactly(
                        images.get(0).toString(), images.get(1).toString(), images.get(2).toString()))
                .hasPathSatisfying("$.images[1].url", v -> v.assertThat().isEqualTo("/api/images/" + images.get(1)))
                .hasPathSatisfying("$.imageUrl", v -> v.assertThat().isEqualTo("/api/images/" + images.get(0)))
                .hasPathSatisfying("$.createdAt", v -> v.assertThat().isNotNull())
                .hasPathSatisfying("$.inStock", v -> v.assertThat().isEqualTo(true));
    }

    @Test
    void archivedProductIsNotFoundExceptForAdmins() { // TC-CAT-13
        Product p = product("Old").archived().save();

        assertThat(mvc.get().uri("/api/products/{id}", p.getId())).hasStatus(404);
        assertThat(mvc.get().uri("/api/products/{id}", p.getId()).cookie(shopper())).hasStatus(404);
        assertThat(mvc.get().uri("/api/products/{id}/recommendations", p.getId()).cookie(shopper())).hasStatus(404);
        assertThat(mvc.get().uri("/api/products/{id}", p.getId()).cookie(admin())).hasStatusOk();
        assertThat(mvc.get().uri("/api/products/{id}/recommendations", p.getId()).cookie(admin())).hasStatusOk();
    }

    @ParameterizedTest
    @CsvSource({"999999", "abc", "0", "-1", "1.5", "99999999999999999999"})
    void unknownOrMalformedIdsAre404(String id) { // TC-CAT-14
        assertThat(mvc.get().uri("/api/products/" + id)).hasStatus(404).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("NOT_FOUND"));
        assertThat(mvc.get().uri("/api/products/" + id + "/recommendations")).hasStatus(404);
    }

    @Test
    void signedInShoppersSeeTheSameCatalogue() {
        Product p = product("Pods").save();
        assertThat(mvc.get().uri("/api/products").cookie(shopper())).hasStatusOk();
        assertThat(mvc.get().uri("/api/products/{id}", p.getId()).cookie(sessionFor(createUser(Role.GENERAL))))
                .hasStatusOk();
    }

    // ---------------------------------------------------------------- C4

    @Test
    void recommendationsAreActiveSameCategoryOthersNewestFirst() { // TC-CAT-15
        Product current = product("Current").save();
        product("Older").save();
        product("Hidden").archived().save();
        product("Other category").category("camera").save();
        for (int i = 1; i <= 11; i++) {
            product("Similar " + i).save();
        }

        List<String> recommended = com.jayway.jsonpath.JsonPath.read(
                bodyOf(mvc.get().uri("/api/products/{id}/recommendations", current.getId()).exchange()), "$[*].name");
        assertThat(recommended).hasSize(10).doesNotContain("Current", "Hidden", "Other category")
                .startsWith("Similar 11", "Similar 10");

        assertThat(mvc.get().uri("/api/products/{id}/recommendations", current.getId()).param("limit", "2"))
                .hasStatusOk().bodyJson()
                .hasPathSatisfying("$[*].name", v -> v.assertThat().asArray().containsExactly("Similar 11", "Similar 10"));
        assertThat(mvc.get().uri("/api/products/{id}/recommendations", current.getId()).param("limit", "20"))
                .hasStatusOk().bodyJson()
                .hasPathSatisfying("$.length()", v -> v.assertThat().isEqualTo(12));
    }

    @ParameterizedTest
    @CsvSource({"0", "21", "x"})
    void recommendationLimitIsBounded(String limit) {
        Product p = product("Current").save();
        assertThat(mvc.get().uri("/api/products/{id}/recommendations", p.getId()).param("limit", limit))
                .hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("limit"));
    }

    @Test
    void catalogueIsReadOnly() {
        assertThat(mvc.post().uri("/api/products").with(xsrf())).hasStatus(401);
        assertThat(mvc.post().uri("/api/products").with(xsrf()).cookie(shopper())).hasStatus(405);
        assertThat(mvc.delete().uri("/api/categories").with(xsrf()).cookie(shopper())).hasStatus(405);
    }
}
