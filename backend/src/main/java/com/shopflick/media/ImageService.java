package com.shopflick.media;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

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
        // The file exists before the row commits: remove it whenever the transaction does not commit, also when
        // the failure comes after this method (a commit error), which the unused-image job could never find.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    storage.delete(key);
                }
            }
        });
        Image image = images.saveAndFlush(new Image(id, key, format, bytes.length, uploadedBy, clock.instant()));
        return toDto(image);
    }

    /** For product saves (P3/P4): every id must name a stored image, otherwise 404 (F8-AC2). */
    @Transactional(readOnly = true)
    public void requireExisting(Collection<UUID> ids) {
        Set<UUID> wanted = new HashSet<>(ids);
        if (images.findAllById(wanted).size() != wanted.size()) {
            throw ApiException.notFound("Image");
        }
    }

    /** Ids of images created before {@code cutoff} that nothing uses (T6.07). */
    @Transactional(readOnly = true)
    public List<UUID> unusedBefore(Instant cutoff) {
        return images.findUnusedIds(cutoff).stream().map(UUID::fromString).toList();
    }

    /**
     * Deletes the image row if it is still unused and returns its storage key, so the caller can
     * remove the file once the row is gone. Empty when the image is in use or already deleted.
     */
    @Transactional
    public Optional<String> deleteIfUnused(UUID id) {
        Optional<String> key = images.findById(id).map(Image::getStorageKey);
        if (key.isEmpty() || images.deleteIfUnused(id) == 0) {
            return Optional.empty();
        }
        return key;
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
