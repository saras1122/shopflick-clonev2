package com.shopflick.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/** Upload checks by content (Principles 3.10) and the file storage adapter. */
public class ImageFormatTest {

    public static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 0, 0, 0, 13};
    public static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16};
    public static final byte[] WEBP = "RIFF\0\0\0\0WEBPVP8 ".getBytes(StandardCharsets.ISO_8859_1);

    @Test
    void recognisesTheThreeFormatsByTheirBytes() {
        assertThat(ImageFormat.detect(PNG)).contains(ImageFormat.PNG);
        assertThat(ImageFormat.detect(JPEG)).contains(ImageFormat.JPEG);
        assertThat(ImageFormat.detect(WEBP)).contains(ImageFormat.WEBP);
        assertThat(ImageFormat.WEBP.contentType()).isEqualTo("image/webp");
        assertThat(ImageFormat.JPEG.extension()).isEqualTo("jpg");
    }

    @Test
    void rejectsEverythingElse() {
        assertThat(ImageFormat.detect(null)).isEmpty();
        assertThat(ImageFormat.detect(new byte[0])).isEmpty();
        assertThat(ImageFormat.detect("GIF89a....".getBytes(StandardCharsets.US_ASCII))).isEmpty();
        assertThat(ImageFormat.detect("<svg xmlns=".getBytes(StandardCharsets.US_ASCII))).isEmpty();
        assertThat(ImageFormat.detect("RIFF\0\0\0\0WAVEfmt ".getBytes(StandardCharsets.ISO_8859_1))).isEmpty();
        assertThat(ImageFormat.detect(new byte[] {(byte) 0xFF, (byte) 0xD8})).isEmpty();
    }

    @Test
    void storageWritesReadsAndDeletes(@TempDir Path root) {
        FileSystemImageStorage storage = new FileSystemImageStorage(root);
        storage.write("ab/one.png", PNG);
        assertThat(Files.exists(root.resolve("ab/one.png"))).isTrue();
        assertThat(storage.read("ab/one.png")).hasValueSatisfying(bytes -> assertThat(bytes).isEqualTo(PNG));
        storage.write("ab/one.png", JPEG);
        assertThat(storage.read("ab/one.png")).hasValueSatisfying(bytes -> assertThat(bytes).isEqualTo(JPEG));
        storage.delete("ab/one.png");
        assertThat(storage.read("ab/one.png")).isEmpty();
        storage.delete("ab/one.png");
    }

    @Test
    void storageKeysCannotLeaveTheRoot(@TempDir Path root) {
        FileSystemImageStorage storage = new FileSystemImageStorage(root.resolve("images"));
        for (String key : new String[] {"../escape.png", "ab/../../escape.png", "", ".", "ab/.."}) {
            assertThatThrownBy(() -> storage.write(key, PNG)).as(key).isInstanceOf(IllegalArgumentException.class);
        }
        assertThatThrownBy(() -> storage.read("../x")).isInstanceOf(IllegalArgumentException.class);
        assertThat(Files.exists(root.resolve("escape.png"))).isFalse();
    }

    @Test
    void ifNoneMatchFollowsRfc9110() {
        String etag = "\"abc\"";
        assertThat(ImageController.matches(null, etag)).isFalse();
        assertThat(ImageController.matches(" ", etag)).isFalse();
        assertThat(ImageController.matches("\"abc\"", etag)).isTrue();
        assertThat(ImageController.matches("W/\"abc\"", etag)).isTrue();
        assertThat(ImageController.matches("\"x\", \"abc\"", etag)).isTrue();
        assertThat(ImageController.matches("*", etag)).isTrue();
        assertThat(ImageController.matches("\"abd\"", etag)).isFalse();
    }
}
