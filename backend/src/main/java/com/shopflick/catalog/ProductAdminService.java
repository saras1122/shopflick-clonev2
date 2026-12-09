package com.shopflick.catalog;

import com.shopflick.common.ApiException;
import com.shopflick.common.ErrorCode;
import com.shopflick.common.LikeEscaper;
import com.shopflick.common.PageResponse;
import com.shopflick.media.ImageService;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** P1–P6: admins list, create, edit, archive and unarchive products (F8). The admin controller calls this. */
@Service
@Transactional(readOnly = true)
public class ProductAdminService {

    public static final int DEFAULT_PAGE_SIZE = 24;
    public static final int MAX_PAGE_SIZE = 100;
    public static final int MAX_QUERY_LENGTH = 100;

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final ImageService images;
    private final Clock clock;

    public ProductAdminService(ProductRepository products, CategoryRepository categories, ImageService images,
            Clock clock) {
        this.products = products;
        this.categories = categories;
        this.images = images;
        this.clock = clock;
    }

    /**
     * P1: archived products included unless {@code archived} says otherwise; {@code q} matches
     * part of the name or the brand; {@code category} is one slug (F8-AC1).
     */
    public PageResponse<AdminProductDto> list(String q, String category, Boolean archived, int page, int size) {
        Long categoryId = category == null || category.isBlank() ? null
                : categories.findBySlug(category.strip())
                        .orElseThrow(() -> ApiException.invalid("category", "Unknown category: " + category))
                        .getId();
        String text = q == null ? "" : q.strip();
        String pattern = text.isEmpty() ? null : LikeEscaper.contains(text);

        Page<Product> result = products.findAll(matching(categoryId, pattern, archived),
                PageRequest.of(page, size, NEWEST_FIRST));
        List<Long> ids = result.getContent().stream().map(Product::getId).toList();
        Map<Long, List<UUID>> imagesByProduct = ids.isEmpty() ? Map.of()
                : products.findImageRows(ids).stream().collect(Collectors.groupingBy(ProductImageRow::productId,
                        Collectors.mapping(ProductImageRow::imageId, Collectors.toList())));
        return PageResponse.of(result, p -> toDto(p, imagesByProduct.getOrDefault(p.getId(), List.of())));
    }

    /** P2: any product, archived or not. */
    public AdminProductDto get(long id) {
        Product product = find(id);
        return toDto(product, product.getImageIds());
    }

    /** P3 (F8-AC2). */
    @Transactional
    public AdminProductDto create(ProductRequest request) {
        Category category = category(request.categorySlug());
        checkImages(request.imageIds());
        Product product = products.saveAndFlush(new Product(category, request.name(), request.brand(),
                request.description(), money(request.mrp()), money(request.sellingPrice()),
                request.stock().intValueExact(), request.imageIds(), clock.instant()));
        return toDto(product, product.getImageIds());
    }

    /**
     * P4 (F8-AC3): the request carries the version the admin saw. A different version means
     * someone else (another admin, or a checkout taking stock) changed the product meanwhile:
     * 409, and nothing is written.
     */
    @Transactional
    public AdminProductDto update(long id, ProductRequest request) {
        if (request.version() == null) {
            throw ApiException.invalid("version", "is required");
        }
        Product product = find(id);
        if (product.getVersion() != request.version()) {
            throw ApiException.conflict(ErrorCode.CONCURRENT_UPDATE,
                    "Someone else changed this product. Reload it and try again.");
        }
        Category category = category(request.categorySlug());
        checkImages(request.imageIds());
        product.update(category, request.name(), request.brand(), request.description(), money(request.mrp()),
                money(request.sellingPrice()), request.stock().intValueExact(), request.imageIds(), clock.instant());
        products.flush();
        return toDto(product, product.getImageIds());
    }

    /** P5 (F8-AC9): hidden from the shop; existing orders keep their snapshot. Repeating it is harmless. */
    @Transactional
    public AdminProductDto archive(long id) {
        Product product = find(id);
        if (!product.isArchived()) {
            product.archive(clock.instant());
            products.flush();
        }
        return toDto(product, product.getImageIds());
    }

    /** P6 (F8-AC9). */
    @Transactional
    public AdminProductDto unarchive(long id) {
        Product product = find(id);
        if (product.isArchived()) {
            product.unarchive(clock.instant());
            products.flush();
        }
        return toDto(product, product.getImageIds());
    }

    private Product find(long id) {
        return products.findWithImagesById(id).orElseThrow(() -> ApiException.notFound("Product"));
    }

    private Category category(String slug) {
        return categories.findBySlug(slug)
                .orElseThrow(() -> ApiException.invalid("categorySlug", "Unknown category: " + slug));
    }

    /** Rupees with exactly two decimals, as stored; validation already allows at most two. */
    private static BigDecimal money(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.UNNECESSARY);
    }

    private void checkImages(List<UUID> imageIds) {
        if (new HashSet<>(imageIds).size() != imageIds.size()) {
            throw ApiException.invalid("imageIds", "must not list an image twice");
        }
        images.requireExisting(imageIds);
    }

    private static Specification<Product> matching(Long categoryId, String pattern, Boolean archived) {
        return (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (archived != null) {
                where.add(cb.equal(root.get("archived"), archived));
            }
            if (categoryId != null) {
                where.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (pattern != null) {
                where.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern, LikeEscaper.ESCAPE),
                        cb.like(cb.lower(root.get("brand")), pattern, LikeEscaper.ESCAPE)));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
    }

    private static AdminProductDto toDto(Product p, List<UUID> imageIds) {
        ProductSummaryDto s = CatalogService.toSummary(p, imageIds.isEmpty() ? null : imageIds.getFirst());
        List<ProductImageDto> list = imageIds.stream()
                .map(id -> new ProductImageDto(id.toString(), ImageService.url(id)))
                .toList();
        return new AdminProductDto(s.id(), s.name(), s.brand(), s.category(), s.mrp(), s.sellingPrice(),
                s.inStock(), s.stock(), s.imageUrl(), p.getDescription(), list, p.getCreatedAt(), p.isArchived(),
                p.getVersion(), p.getUpdatedAt());
    }
}
