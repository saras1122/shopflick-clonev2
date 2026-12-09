package com.shopflick.media;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Stores and serves images (Principles 3.10, ADR-0005). Other features use images through this class. */
@Service
public class ImageService {

    /** 5 MB, the upload limit (Principles 3.10). */
    public static final long MAX_BYTES = 5L * 1024 * 1024;

    private static final Logger log = LoggerFactory.getLogger(ImageService.class);

    private final ImageRepository images;
    private final ImageStorage storage;
    private final Clock clock;

    public ImageService(ImageRepository images, ImageStorage storage, Clock clock) {
        this.images = images;
        this.storage = storage;
        this.clock = clock;
    }

    public static String url(UUID id) {
        return id == null ? null : "/api/images/" + id;
    }

    /**
     * Checks the bytes and stores them under a server-generated key.
     *
     * @param uploadedBy the uploading admin's id, or {@code null} for seeded images
     */
    @Transactional
    public ImageDto store(byte[] bytes, Long uploadedBy) {
        if (bytes == null || bytes.length == 0) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "The file is empty.");
        }
        if (bytes.length > MAX_BYTES) {
            throw new ApiException(ErrorCode.FILE_TOO_LARGE, "The file is larger than 5 MB.");
        }
        ImageFormat format = ImageFormat.detect(bytes).orElseThrow(() -> new ApiException(
                ErrorCode.UNSUPPORTED_MEDIA_TYPE, "Only JPEG, PNG and WebP images are accepted."));
        UUID id = UUID.randomUUID();
        String key = id.toString().substring(0, 2) + "/" + id + "." + format.extension();
        storage.write(key, bytes);
        try {
            Image image = images.saveAndFlush(new Image(id, key, format, bytes.length, uploadedBy, clock.instant()));
            return toDto(image);
        } catch (RuntimeException e) {
            storage.delete(key);
            throw e;
        }
    }

    /** The image with this id; an unknown or malformed id, or a missing file, is a 404. */
    @Transactional(readOnly = true)
    public ImageContent load(String id) {
        Image image = parse(id).flatMap(images::findById).orElseThrow(() -> ApiException.notFound("Image"));
        byte[] bytes = storage.read(image.getStorageKey()).orElseThrow(() -> {
            log.warn("Image {} has no file at {}", image.getId(), image.getStorageKey());
            return ApiException.notFound("Image");
        });
        return new ImageContent(image.getId(), image.getContentType(), bytes);
    }

    private static Optional<UUID> parse(String id) {
        try {
            UUID uuid = UUID.fromString(id);
            // fromString accepts short forms such as "1-2-3-4-5"; only the canonical form is an id.
            return uuid.toString().equalsIgnoreCase(id) ? Optional.of(uuid) : Optional.empty();
        } catch (IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    private static ImageDto toDto(Image image) {
        return new ImageDto(image.getId().toString(), url(image.getId()), image.getContentType(),
                image.getSizeBytes());
    }
}
