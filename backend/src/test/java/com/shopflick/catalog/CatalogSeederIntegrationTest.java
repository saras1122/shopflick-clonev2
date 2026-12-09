package com.shopflick.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.config.AppProperties;
import com.shopflick.media.ImageService;
import com.shopflick.support.IntegrationTest;
import java.time.Duration;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

/** F2-AC17: TC-CAT-17. The demo catalogue loads once, only when enabled. */
class CatalogSeederIntegrationTest extends IntegrationTest {

    @Autowired
    private CategoryRepository categories;

    @Autowired
    private ProductRepository products;

    @Autowired
    private ImageService images;

    @Autowired
    private JsonMapper json;

    @Autowired
    private TransactionTemplate transaction;

    @Autowired
    private AppProperties defaults;

    private CatalogSeeder seeder(boolean demo) {
        AppProperties properties = new AppProperties(
                new AppProperties.Auth("x".repeat(32), false, Duration.ofHours(8)),
                new AppProperties.Admin(null, null), defaults.images(), new AppProperties.Seed(demo),
                ZoneId.of("Asia/Kolkata"), "http://localhost:3000");
        return new CatalogSeeder(properties, categories, products, images, json, transaction, clock);
    }

    @Test
    void seedsTheDemoCatalogueOnceWhenEnabled() throws Exception { // TC-CAT-17
        seeder(true).run(new DefaultApplicationArguments());
        long seeded = products.count();
        assertThat(seeded).isGreaterThanOrEqualTo(50);
        assertThat(jdbc.queryForObject("SELECT COUNT(DISTINCT category_id) FROM products", Long.class)).isEqualTo(13);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM products p WHERE NOT EXISTS "
                + "(SELECT 1 FROM product_images i WHERE i.product_id = p.id)", Long.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM products WHERE category_id = "
                + "(SELECT id FROM categories WHERE slug = 'shoes')", Long.class)).isGreaterThanOrEqualTo(6);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM products WHERE stock = 0", Long.class)).isPositive();

        // A restart adds nothing.
        assertThat(seeder(true).seed()).isZero();
        assertThat(products.count()).isEqualTo(seeded);

        // Seeded images are served.
        String imageUrl = com.jayway.jsonpath.JsonPath.read(
                mvc.get().uri("/api/products").exchange().getResponse().getContentAsString(), "$.items[0].imageUrl");
        assertThat(mvc.get().uri(imageUrl)).hasStatusOk();
    }

    @Test
    void doesNothingWhenDisabled() throws Exception { // TC-CAT-17 (prod without the flag)
        seeder(false).run(new DefaultApplicationArguments());
        assertThat(products.count()).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM images", Long.class)).isZero();
    }

    @Test
    void theTestProfileDoesNotSeed() {
        assertThat(defaults.seed().demo()).isFalse();
    }
}
