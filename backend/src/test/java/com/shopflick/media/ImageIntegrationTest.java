package com.shopflick.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.support.IntegrationTest;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;

/** C5 (F8-AC5): TC-CAT-16, plus the content checks every stored image passes. */
class ImageIntegrationTest extends IntegrationTest {

    @Autowired
    private ImageService images;

    @Autowired
    private ImageStorage storage;

    @Autowired
    private ImageRepository repository;

    @Test
    void servesBytesWithTypeAndLongCaching() throws Exception { // TC-CAT-16
        ImageDto image = images.store(ImageFormatTest.PNG, null);
        assertThat(image.url()).isEqualTo("/api/images/" + image.id());
        assertThat(image.contentType()).isEqualTo("image/png");
        assertThat(image.sizeBytes()).isEqualTo(ImageFormatTest.PNG.length);

        assertThat(mvc.get().uri(image.url())).hasStatusOk()
                .hasContentType("image/png")
                .hasHeader(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable")
                .hasHeader(HttpHeaders.ETAG, "\"" + image.id() + "\"")
                .hasBodyTextEqualTo(new String(ImageFormatTest.PNG, java.nio.charset.StandardCharsets.ISO_8859_1));
        assertThat(mvc.get().uri(image.url()).exchange().getResponse().getContentAsByteArray())
                .isEqualTo(ImageFormatTest.PNG);
    }

    @Test
    void matchingIfNoneMatchIs304() { // TC-CAT-16
        ImageDto image = images.store(ImageFormatTest.JPEG, null);
        String etag = "\"" + image.id() + "\"";

        assertThat(mvc.get().uri(image.url()).header(HttpHeaders.IF_NONE_MATCH, etag))
                .hasStatus(304)
                .hasHeader(HttpHeaders.ETAG, etag)
                .hasHeader(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable");
        assertThat(mvc.get().uri(image.url()).header(HttpHeaders.IF_NONE_MATCH, "\"other\"")).hasStatusOk();
    }

    @Test
    void unknownMalformedOrMissingImagesAre404() { // TC-CAT-16
        ImageDto image = images.store(ImageFormatTest.WEBP, null);
        storage.delete(repository.findById(java.util.UUID.fromString(image.id())).orElseThrow().getStorageKey());

        for (String id : new String[] {"6f1c2a9e-4b7d-4f0e-9a1b-2c3d4e5f6a7b", "abc", "1-2-3-4-5", image.id()}) {
            assertThat(mvc.get().uri("/api/images/" + id)).as(id).hasStatus(404).bodyJson()
                    .hasPathSatisfying("$.code", v -> v.assertThat().isEqualTo("NOT_FOUND"));
        }
    }

    @Test
    void imagesArePublicAndReadOnly() {
        ImageDto image = images.store(ImageFormatTest.PNG, null);
        assertThat(mvc.get().uri(image.url()).cookie(shopper())).hasStatusOk();
        assertThat(mvc.delete().uri(image.url()).with(xsrf())).hasStatus(401);
        assertThat(mvc.delete().uri(image.url()).with(xsrf()).cookie(shopper())).hasStatus(405);
    }

    @Test
    void storeChecksContentAndSize() {
        assertCode(() -> images.store(new byte[0], null), ErrorCode.VALIDATION_FAILED);
        assertCode(() -> images.store(null, null), ErrorCode.VALIDATION_FAILED);
        assertCode(() -> images.store("GIF89a".getBytes(), null), ErrorCode.UNSUPPORTED_MEDIA_TYPE);
        byte[] big = Arrays.copyOf(ImageFormatTest.PNG, (int) ImageService.MAX_BYTES + 1);
        assertCode(() -> images.store(big, null), ErrorCode.FILE_TOO_LARGE);
        byte[] limit = Arrays.copyOf(ImageFormatTest.PNG, (int) ImageService.MAX_BYTES);
        assertThat(images.store(limit, null).sizeBytes()).isEqualTo(ImageService.MAX_BYTES);
        assertThat(repository.count()).isEqualTo(1);
    }

    @Test
    void storageKeysAreServerGenerated() {
        ImageDto image = images.store(ImageFormatTest.WEBP, null);
        String key = repository.findById(java.util.UUID.fromString(image.id())).orElseThrow().getStorageKey();
        assertThat(key).isEqualTo(image.id().substring(0, 2) + "/" + image.id() + ".webp");
    }

    @Test
    void aFileIsRemovedWhenTheUploadDoesNotCommit(@Autowired PlatformTransactionManager transactions) { // #33
        TransactionTemplate template = new TransactionTemplate(transactions);
        ImageDto image = template.execute(status -> {
            ImageDto stored = images.store(ImageFormatTest.PNG, null);
            status.setRollbackOnly(); // stands in for a failure after store(), such as a failing commit
            return stored;
        });
        assertThat(repository.findById(java.util.UUID.fromString(image.id()))).isEmpty();
        String key = image.id().substring(0, 2) + "/" + image.id() + ".png";
        assertThat(storage.read(key)).isEmpty();
    }

    private static void assertCode(org.assertj.core.api.ThrowableAssert.ThrowingCallable call, ErrorCode code) {
        assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.code()).isEqualTo(code));
    }
}
