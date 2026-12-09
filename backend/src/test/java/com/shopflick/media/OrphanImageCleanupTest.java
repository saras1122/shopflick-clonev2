package com.shopflick.media;

import static org.assertj.core.api.Assertions.assertThat;

import com.shopflick.auth.Role;
import com.shopflick.auth.User;
import com.shopflick.support.IntegrationTest;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

/** T6.07: TC-IMG-09. */
class OrphanImageCleanupTest extends IntegrationTest {

    @Autowired
    private ImageService images;

    @Autowired
    private ImageStorage storage;

    @Autowired
    private ImageRepository repository;

    @Autowired
    private OrphanImageCleanup cleanup;

    private String storedAt(Instant when) {
        Instant now = clock.instant();
        clock.set(when);
        try {
            return images.store(ImageFormatTest.PNG, null).id();
        } finally {
            clock.set(now);
        }
    }

    private boolean exists(String id) {
        return repository.findById(UUID.fromString(id)).isPresent();
    }

    private String key(String id) {
        return repository.findById(UUID.fromString(id)).orElseThrow().getStorageKey();
    }

    private void attach(long productId, String imageId) {
        jdbc.update("INSERT INTO product_images (product_id, position, image_id) VALUES (?, 0, CAST(? AS UUID))",
                productId, imageId);
    }

    @Test
    void deletesOnlyOldUnusedImages() { // TC-IMG-09
        Instant old = clock.instant().minus(Duration.ofHours(25));
        String unused = storedAt(old);
        String unusedKey = key(unused);
        String recent = storedAt(clock.instant().minus(Duration.ofHours(23)));
        String onProduct = storedAt(old);
        attach(product("Pods", "100.00", 5, false), onProduct);
        String onArchivedProduct = storedAt(old);
        attach(product("Old Pods", "100.00", 5, true), onArchivedProduct);

        // An image that only an order still shows: bought, then removed from the product.
        String onOrder = storedAt(old);
        long sold = product("Cable", "100.00", 5, false);
        attach(sold, onOrder);
        User shopper = createUser(Role.GENERAL);
        jdbc.update("INSERT INTO cart_items (user_id, product_id, quantity, created_at, updated_at) "
                + "VALUES (?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)", shopper.getId(), sold);
        assertThat(mvc.post().uri("/api/orders").with(xsrf()).cookie(sessionFor(shopper))
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"shipping":{"fullName":"Asha Rao","email":"asha@example.com","mobile":"0987654321",
                         "address":"12 MG Road","pincode":"110001","city":"Delhi"}}""")).hasStatus(201);
        jdbc.update("DELETE FROM product_images WHERE product_id = ?", sold);

        assertThat(cleanup.run()).isEqualTo(1);

        assertThat(exists(unused)).isFalse();
        assertThat(storage.read(unusedKey)).isEmpty();
        assertThat(exists(recent)).isTrue();
        assertThat(exists(onProduct)).isTrue();
        assertThat(exists(onArchivedProduct)).isTrue();
        assertThat(exists(onOrder)).isTrue();
        assertThat(storage.read(key(onOrder))).isPresent();
        assertThat(cleanup.run()).isZero();
    }
}
