package com.shopflick.catalog;

import com.shopflick.media.ImageService;
import com.shopflick.support.IntegrationTest;
import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;

/** Catalogue fixtures: products with real stored images, created at controllable times. */
abstract class CatalogTest extends IntegrationTest {

    @Autowired
    protected CategoryRepository categoryRepository;

    @Autowired
    protected ProductRepository productRepository;

    @Autowired
    protected ImageService imageService;

    private Instant nextCreatedAt;

    protected Builder product(String name) {
        return new Builder(name);
    }

    /** A tiny distinct PNG; only its leading bytes matter to the server. */
    protected UUID image() {
        byte[] png = ByteBuffer.allocate(24).put(new byte[] {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'})
                .putLong(UUID.randomUUID().getMostSignificantBits()).array();
        return UUID.fromString(imageService.store(png, null).id());
    }

    protected final class Builder {
        private final String name;
        private String category = "airpodes";
        private String brand = "boAt";
        private String price = "999.00";
        private String mrp;
        private int stock = 10;
        private int images = 1;
        private boolean archived;
        private Instant createdAt;
        private String description = "Line one\nLine two";

        private Builder(String name) {
            this.name = name;
        }

        Builder category(String slug) {
            this.category = slug;
            return this;
        }

        Builder brand(String brand) {
            this.brand = brand;
            return this;
        }

        Builder price(String price) {
            this.price = price;
            return this;
        }

        Builder mrp(String mrp) {
            this.mrp = mrp;
            return this;
        }

        Builder stock(int stock) {
            this.stock = stock;
            return this;
        }

        Builder images(int images) {
            this.images = images;
            return this;
        }

        Builder archived() {
            this.archived = true;
            return this;
        }

        Builder createdAt(Instant createdAt) {
            this.createdAt = createdAt;
            return this;
        }

        Builder description(String description) {
            this.description = description;
            return this;
        }

        /** Saves it. Without an explicit time, each product is one minute newer than the previous one. */
        Product save() {
            Instant when = createdAt;
            if (when == null) {
                nextCreatedAt = nextCreatedAt == null ? clock.instant().minus(Duration.ofDays(1))
                        : nextCreatedAt.plus(Duration.ofMinutes(1));
                when = nextCreatedAt;
            }
            List<UUID> imageIds = new ArrayList<>();
            for (int i = 0; i < images; i++) {
                imageIds.add(image());
            }
            Category c = categoryRepository.findBySlug(category).orElseThrow();
            Product product = new Product(c, name, brand, description, new BigDecimal(mrp == null ? price : mrp),
                    new BigDecimal(price), stock, imageIds, when);
            if (archived) {
                product.archive(when);
            }
            return productRepository.saveAndFlush(product);
        }
    }
}
