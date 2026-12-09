package com.shopflick.admin;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.http.MediaType;

/** P1–P6 (F8-AC1…3, F8-AC9, F8-AC10): TC-ADM-P-02…08 and TC-ADM-P-10…13. */
class AdminProductIntegrationTest extends AdminTestSupport {

    @Test
    void createsAProductWithImagesInOrder() { // TC-ADM-P-02
        Admin admin = newAdmin();
        String first = storedImage();
        String second = storedImage();
        var result = createProduct(admin, productJson(Map.of("imageIds", List.of(second, first))));
        long id = createdId(result);
        assertThat(result.getResponse().getHeader("Location")).isEqualTo("/api/admin/products/" + id);
        assertThat(result).bodyJson()
                .hasPathSatisfying("$.name", v -> v.assertThat().isEqualTo("Rockerz 450"))
                .hasPathSatisfying("$.category.slug", v -> v.assertThat().isEqualTo("earphones"))
                .hasPathSatisfying("$.images[0].id", v -> v.assertThat().isEqualTo(second))
                .hasPathSatisfying("$.images[1].id", v -> v.assertThat().isEqualTo(first))
                .hasPathSatisfying("$.imageUrl", v -> v.assertThat().isEqualTo("/api/images/" + second))
                .hasPathSatisfying("$.archived", v -> v.assertThat().isEqualTo(false))
                .hasPathSatisfying("$.version", v -> v.assertThat().isEqualTo(0))
                .hasPathSatisfying("$.stock", v -> v.assertThat().isEqualTo(12));
        assertThat(body(result)).contains("\"mrp\":2990.00", "\"sellingPrice\":1499.00");
        // The shop sees it at once (F8-AC8).
        assertThat(mvc.get().uri("/api/products/" + id)).hasStatusOk();
    }

    @Test
    void sellingPriceAboveMrpIsRejected() { // TC-ADM-P-03
        Admin admin = newAdmin();
        assertThat(createProduct(admin, productJson(Map.of("mrp", 100, "sellingPrice", 100.01)))).hasStatus(400)
                .bodyJson().hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("sellingPrice"));
        assertThat(count()).isZero();
        assertThat(createdId(createProduct(admin, productJson(Map.of("mrp", 100, "sellingPrice", 100))))).isPositive();
    }

    @Test
    void anUnknownCategoryIsAFieldError() { // TC-ADM-P-04
        Admin admin = newAdmin();
        assertThat(createProduct(admin, productJson(Map.of("categorySlug", "toys")))).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("categorySlug"));
    }

    static List<Object[]> badFields() {
        String name201 = "n".repeat(201);
        return List.of(
                new Object[] {"name", ""}, new Object[] {"name", "   "}, new Object[] {"name", name201},
                new Object[] {"brand", ""}, new Object[] {"brand", "b".repeat(101)},
                new Object[] {"imageIds", List.of()}, new Object[] {"imageIds", nineIds()},
                new Object[] {"mrp", -1}, new Object[] {"mrp", 10_000_000}, new Object[] {"mrp", 1.234},
                new Object[] {"sellingPrice", -0.01},
                new Object[] {"stock", -1}, new Object[] {"stock", 1.5}, new Object[] {"stock", 1_000_001},
                new Object[] {"description", "d".repeat(4001)});
    }

    private static List<String> nineIds() {
        return java.util.stream.Stream.generate(() -> UUID.randomUUID().toString()).limit(9).toList();
    }

    @ParameterizedTest(name = "{0} = {1}")
    @MethodSource("badFields")
    void badFieldsAreNamed(String field, Object value) { // TC-ADM-P-05
        Admin admin = newAdmin();
        assertThat(createProduct(admin, productJson(Map.of(field, value)))).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("VALIDATION_FAILED"))
                .hasPathSatisfying("$.errors[*].field", v -> v.assertThat().asList().contains(field));
    }

    @Test
    void missingFieldsAreNamed() { // TC-ADM-P-05
        Admin admin = newAdmin();
        Map<String, Object> none = new HashMap<>();
        for (String field : List.of("name", "brand", "categorySlug", "imageIds", "mrp", "sellingPrice", "stock")) {
            none.put(field, null);
        }
        var result = createProduct(admin, productJson(none));
        assertThat(result).hasStatus(400);
        List<String> fields = JsonPath.read(body(result), "$.errors[*].field");
        assertThat(fields).contains("name", "brand", "categorySlug", "imageIds", "mrp", "sellingPrice", "stock");
    }

    @Test
    void imagesMustExistAndNotRepeat() { // TC-ADM-P-06
        Admin admin = newAdmin();
        assertThat(createProduct(admin, productJson(Map.of("imageIds", List.of(UUID.randomUUID().toString())))))
                .hasStatus(404).bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("NOT_FOUND"));
        String image = storedImage();
        assertThat(createProduct(admin, productJson(Map.of("imageIds", List.of(image, image))))).hasStatus(400)
                .bodyJson().hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("imageIds"));
        assertThat(createProduct(admin, productJson(Map.of("imageIds", List.of("not-a-uuid"))))).hasStatus(400);
        assertThat(count()).isZero();
    }

    @Test
    void onlyWhitelistedFieldsBind() { // TC-ADM-P-07
        Admin admin = newAdmin();
        var result = createProduct(admin, productJson(Map.of("id", 777, "archived", true,
                "createdAt", "2000-01-01T00:00:00Z", "version", 9)));
        long id = createdId(result);
        assertThat(id).isNotEqualTo(777);
        assertThat(result).bodyJson()
                .hasPathSatisfying("$.archived", v -> v.assertThat().isEqualTo(false))
                .hasPathSatisfying("$.version", v -> v.assertThat().isEqualTo(0))
                .hasPathSatisfying("$.createdAt", v -> v.assertThat().asString().doesNotStartWith("2000"));
    }

    @Test
    void updatesWithTheCurrentVersionOnly() { // TC-ADM-P-08
        Admin admin = newAdmin();
        long id = createdId(createProduct(admin, productJson()));
        clock.advance(Duration.ofMinutes(5));
        String image = storedImage();
        var updated = updateProduct(admin, id, productJson(Map.of("name", "Rockerz 550", "sellingPrice", 1299,
                "stock", 3, "categorySlug", "speakers", "imageIds", List.of(image), "version", 0)));
        assertThat(updated).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.name", v -> v.assertThat().isEqualTo("Rockerz 550"))
                .hasPathSatisfying("$.category.slug", v -> v.assertThat().isEqualTo("speakers"))
                .hasPathSatisfying("$.images.length()", v -> v.assertThat().isEqualTo(1))
                .hasPathSatisfying("$.images[0].id", v -> v.assertThat().isEqualTo(image))
                .hasPathSatisfying("$.stock", v -> v.assertThat().isEqualTo(3))
                .hasPathSatisfying("$.version", v -> v.assertThat().isEqualTo(1));
        assertThat(body(mvc.get().uri("/api/products/" + id).exchange())).contains("\"sellingPrice\":1299.00");

        assertThat(updateProduct(admin, id, productJson(Map.of("name", "Stale", "version", 0)))).hasStatus(409)
                .bodyJson().hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("CONCURRENT_UPDATE"));
        assertThat(updateProduct(admin, id, productJson())).hasStatus(400).bodyJson()
                .hasPathSatisfying("$.errors[0].field", v -> v.assertThat().isEqualTo("version"));
        assertThat(jdbc.queryForObject("SELECT name FROM products WHERE id = ?", String.class, id))
                .isEqualTo("Rockerz 550");
    }

    @Test
    void aCheckoutTakingStockAlsoMakesAnOpenFormStale() { // TC-ADM-P-08
        Admin admin = newAdmin();
        long id = createdId(createProduct(admin, productJson()));
        jdbc.update("UPDATE products SET stock = stock - 1, version = version + 1 WHERE id = ?", id);
        assertThat(updateProduct(admin, id, productJson(Map.of("version", 0)))).hasStatus(409);
    }

    @Test
    void unknownProductsAre404() { // TC-ADM-P-10
        Admin admin = newAdmin();
        assertThat(updateProduct(admin, 999_999, productJson(Map.of("version", 0)))).hasStatus(404);
        assertThat(mvc.get().uri("/api/admin/products/999999").cookie(admin.session())).hasStatus(404);
        assertThat(mvc.post().uri("/api/admin/products/999999/archive").with(xsrf()).cookie(admin.session()))
                .hasStatus(404);
        assertThat(mvc.post().uri("/api/admin/products/999999/unarchive").with(xsrf()).cookie(admin.session()))
                .hasStatus(404);
    }

    @Test
    void archivingHidesFromTheShopAndUnarchivingRestores() { // TC-ADM-P-11
        Admin admin = newAdmin();
        long id = createdId(createProduct(admin, productJson()));
        long sibling = createdId(createProduct(admin, productJson(Map.of("name", "Sibling"))));
        User shopper = createUser(Role.GENERAL);

        assertThat(mvc.post().uri("/api/admin/products/" + id + "/archive").with(xsrf()).cookie(admin.session()))
                .hasStatusOk().bodyJson().hasPathSatisfying("$.archived", v -> v.assertThat().isEqualTo(true));
        assertThat(mvc.post().uri("/api/admin/products/" + id + "/archive").with(xsrf()).cookie(admin.session()))
                .hasStatusOk();
        assertThat(mvc.get().uri("/api/products/" + id).cookie(sessionFor(shopper))).hasStatus(404);
        assertThat(mvc.get().uri("/api/products/" + id)).hasStatus(404);
        assertThat(body(mvc.get().uri("/api/products?category=earphones").exchange())).doesNotContain("\"id\":" + id + ",");
        assertThat(body(mvc.get().uri("/api/products/" + sibling + "/recommendations").exchange()))
                .doesNotContain("\"id\":" + id + ",");
        assertThat(body(mvc.get().uri("/api/categories").exchange())).contains("\"slug\":\"earphones\"");
        assertThat(mvc.get().uri("/api/products/" + id).cookie(admin.session())).hasStatusOk();

        assertThat(mvc.post().uri("/api/admin/products/" + id + "/unarchive").with(xsrf()).cookie(admin.session()))
                .hasStatusOk().bodyJson().hasPathSatisfying("$.archived", v -> v.assertThat().isEqualTo(false));
        assertThat(mvc.get().uri("/api/products/" + id)).hasStatusOk();
    }

    @Test
    void ordersStillShowArchivedProducts() { // TC-ADM-P-12
        Admin admin = newAdmin();
        long id = createdId(createProduct(admin, productJson()));
        User shopper = createUser(Role.GENERAL);
        var session = sessionFor(shopper);
        jdbc.update("INSERT INTO cart_items (user_id, product_id, quantity, created_at, updated_at) "
                + "VALUES (?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)", shopper.getId(), id);
        var order = mvc.post().uri("/api/orders").with(xsrf()).cookie(session).contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"shipping":{"fullName":"Asha Rao","email":"asha@example.com","mobile":"0987654321",
                         "address":"12 MG Road","pincode":"110001","city":"Delhi"}}""").exchange();
        long orderId = ((Number) JsonPath.read(body(order), "$.id")).longValue();

        assertThat(mvc.post().uri("/api/admin/products/" + id + "/archive").with(xsrf()).cookie(admin.session()))
                .hasStatusOk();
        assertThat(mvc.get().uri("/api/orders/" + orderId).cookie(session)).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.items[0].name", v -> v.assertThat().isEqualTo("Rockerz 450"))
                .hasPathSatisfying("$.items[0].imageUrl", v -> v.assertThat().asString().startsWith("/api/images/"));
    }

    @Test
    void listsEverythingWithFilters() { // TC-ADM-P-13
        Admin admin = newAdmin();
        long active = createdId(createProduct(admin, productJson(Map.of("name", "Active Pods"))));
        clock.advance(Duration.ofMinutes(1));
        long archived = createdId(createProduct(admin, productJson(Map.of("name", "Old Pods", "brand", "Noise"))));
        mvc.post().uri("/api/admin/products/" + archived + "/archive").with(xsrf()).cookie(admin.session()).exchange();
        clock.advance(Duration.ofMinutes(1));
        long speaker = createdId(createProduct(admin, productJson(Map.of("name", "Stone", "categorySlug", "speakers"))));

        assertThat(mvc.get().uri("/api/admin/products").cookie(admin.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.totalItems", v -> v.assertThat().isEqualTo(3))
                .hasPathSatisfying("$.size", v -> v.assertThat().isEqualTo(24))
                .hasPathSatisfying("$.items[0].id", v -> v.assertThat().isEqualTo((int) speaker))
                .hasPathSatisfying("$.items[1].archived", v -> v.assertThat().isEqualTo(true))
                .hasPathSatisfying("$.items[1].images.length()", v -> v.assertThat().isEqualTo(1));
        assertThat(mvc.get().uri("/api/admin/products?archived=true").cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.items[*].id", v -> v.assertThat().asList().containsExactly((int) archived));
        assertThat(mvc.get().uri("/api/admin/products?archived=false&category=earphones").cookie(admin.session()))
                .bodyJson().hasPathSatisfying("$.items[*].id", v -> v.assertThat().asList().containsExactly((int) active));
        assertThat(mvc.get().uri("/api/admin/products?q=noise").cookie(admin.session())).bodyJson()
                .hasPathSatisfying("$.items[*].id", v -> v.assertThat().asList().containsExactly((int) archived));
        assertThat(mvc.get().uri("/api/admin/products?category=toys").cookie(admin.session())).hasStatus(400);
        assertThat(mvc.get().uri("/api/admin/products?archived=maybe").cookie(admin.session())).hasStatus(400);
        assertThat(mvc.get().uri("/api/admin/products/" + archived).cookie(admin.session())).hasStatusOk().bodyJson()
                .hasPathSatisfying("$.archived", v -> v.assertThat().isEqualTo(true));
    }

    private long count() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM products", Long.class);
    }
}
