package com.shopflick.catalog;

import com.shopflick.common.LikeEscaper;
import com.shopflick.auth.Role;
import com.shopflick.auth.SessionUser;
import com.shopflick.common.ApiException;
import com.shopflick.common.PageResponse;
import com.shopflick.media.ImageService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.nio.ByteBuffer;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The public catalogue: categories, product list and search, product page, recommendations (F2). */
@Service
@Transactional(readOnly = true)
public class CatalogService {

    public static final int DEFAULT_PAGE_SIZE = 24;
    public static final int MAX_PAGE_SIZE = 100;
    public static final int MAX_QUERY_LENGTH = 100;
    public static final int DEFAULT_RECOMMENDATIONS = 10;
    public static final int MAX_RECOMMENDATIONS = 20;

    private final CategoryRepository categories;
    private final ProductRepository products;

    public CatalogService(CategoryRepository categories, ProductRepository products) {
        this.categories = categories;
        this.products = products;
    }

    /** C1: the 13 categories in display order, in one SQL statement. */
    public List<CategoryDto> categories() {
        return categories.findTiles().stream()
                .map(row -> new CategoryDto((String) row[0], (String) row[1], ((Number) row[2]).longValue(),
                        ImageService.url(toUuid(row[3]))))
                .toList();
    }

    /**
     * C2: active products, filtered by category (OR), text, price range and stock (all AND-ed),
     * sorted and paged on the server (F2, F14).
     */
    public PageResponse<ProductSummaryDto> search(ProductQuery query) {
        ProductSort sort = ProductSort.fromParam(query.sort()).orElseThrow(
                () -> ApiException.invalid("sort", "must be one of newest, price_asc, price_desc"));
        if (!query.hasValidPriceRange()) {
            throw ApiException.invalid("maxPrice", "must be at least minPrice");
        }
        List<Long> categoryIds = categoryIds(query.categories());
        String pattern = query.q().isEmpty() ? null : LikeEscaper.contains(query.q());

        Page<Product> page = products.findAll(matching(categoryIds, pattern, query),
                PageRequest.of(query.page(), query.size(), order(sort)));
        Map<Long, UUID> thumbnails = thumbnails(page.getContent());
        return PageResponse.of(page, p -> toSummary(p, thumbnails.get(p.getId())));
    }

    /** C3: an archived product is visible only to admins; everyone else gets a 404 (F2-AC18). */
    public ProductDetailDto product(String id, SessionUser viewer) {
        Product product = parseId(id).flatMap(products::findWithImagesById)
                .filter(p -> !p.isArchived() || isAdmin(viewer))
                .orElseThrow(CatalogService::productNotFound);
        List<UUID> imageIds = product.getImageIds();
        List<ProductImageDto> images = imageIds.stream()
                .map(imageId -> new ProductImageDto(imageId.toString(), ImageService.url(imageId)))
                .toList();
        ProductSummaryDto s = toSummary(product, imageIds.isEmpty() ? null : imageIds.getFirst());
        return new ProductDetailDto(s.id(), s.name(), s.brand(), s.category(), s.mrp(), s.sellingPrice(),
                s.inStock(), s.stock(), s.imageUrl(), product.getDescription(), images, product.getCreatedAt());
    }

    /** C4: up to {@code limit} active products of the same category, newest first, never the product itself. */
    public List<ProductSummaryDto> recommendations(String id, int limit, SessionUser viewer) {
        Product product = parseId(id).flatMap(products::findById)
                .filter(p -> !p.isArchived() || isAdmin(viewer))
                .orElseThrow(CatalogService::productNotFound);
        List<Product> similar = products.findByCategoryIdAndArchivedFalseAndIdNot(product.getCategory().getId(),
                product.getId(), order(ProductSort.NEWEST), Limit.of(limit));
        Map<Long, UUID> thumbnails = thumbnails(similar);
        return similar.stream().map(p -> toSummary(p, thumbnails.get(p.getId()))).toList();
    }

    /** For other features (cart, orders): an active product, or 404 (F4-AC13). */
    public Product requireActiveProduct(long id) {
        return products.findById(id).filter(p -> !p.isArchived()).orElseThrow(CatalogService::productNotFound);
    }

    /** Card summaries for products another feature already holds, thumbnails read in one query. */
    public Map<Long, ProductSummaryDto> summaries(Collection<Product> list) {
        Map<Long, UUID> thumbnails = thumbnails(list);
        Map<Long, ProductSummaryDto> result = new java.util.LinkedHashMap<>();
        for (Product p : list) {
            result.put(p.getId(), toSummary(p, thumbnails.get(p.getId())));
        }
        return result;
    }

    /** Each product's first image id, for order snapshots (F5-AC12). */
    public Map<Long, UUID> firstImageIds(Collection<Product> list) {
        return thumbnails(list);
    }

    /** For checkout: takes the whole quantity or nothing (F5-AC7). Joins the caller's transaction. */
    @Transactional
    public boolean takeStock(long productId, int quantity, Instant now) {
        return products.takeStock(productId, quantity, now) == 1;
    }

    /** For cancellation: puts the quantity back (F6-AC6). Joins the caller's transaction. */
    @Transactional
    public void returnStock(long productId, int quantity, Instant now) {
        products.returnStock(productId, quantity, now);
    }

    /** The stock as committed now, for "only N available" messages. */
    @Transactional(readOnly = true)
    public int currentStock(long productId) {
        return products.currentStock(productId);
    }

    private List<Long> categoryIds(List<String> slugs) {
        if (slugs.isEmpty()) {
            return List.of();
        }
        Set<String> wanted = new LinkedHashSet<>(slugs);
        List<Category> found = categories.findBySlugIn(wanted);
        if (found.size() != wanted.size()) {
            Set<String> known = found.stream().map(Category::getSlug).collect(Collectors.toSet());
            String unknown = wanted.stream().filter(s -> !known.contains(s)).findFirst().orElseThrow();
            throw ApiException.invalid("category", "Unknown category: " + unknown);
        }
        return found.stream().map(Category::getId).toList();
    }

    private static Specification<Product> matching(List<Long> categoryIds, String pattern, ProductQuery filters) {
        return (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            where.add(cb.isFalse(root.get("archived")));
            if (!categoryIds.isEmpty()) {
                where.add(root.get("category").get("id").in(categoryIds));
            }
            if (pattern != null) {
                Join<Product, Category> category = root.join("category");
                where.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern, LikeEscaper.ESCAPE),
                        cb.like(cb.lower(category.get("slug")), pattern, LikeEscaper.ESCAPE),
                        cb.like(cb.lower(category.get("label")), pattern, LikeEscaper.ESCAPE)));
            }
            if (filters.minPrice() != null) {
                where.add(cb.greaterThanOrEqualTo(root.<BigDecimal>get("sellingPrice"), filters.minPrice()));
            }
            if (filters.maxPrice() != null) {
                where.add(cb.lessThanOrEqualTo(root.<BigDecimal>get("sellingPrice"), filters.maxPrice()));
            }
            if (filters.inStock()) {
                where.add(cb.greaterThan(root.<Integer>get("stock"), 0));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
    }

    private static Sort order(ProductSort sort) {
        Sort primary = sort.ascending() ? Sort.by(sort.property()).ascending() : Sort.by(sort.property()).descending();
        return primary.and(Sort.by("id").descending());
    }

    private Map<Long, UUID> thumbnails(Collection<Product> page) {
        if (page.isEmpty()) {
            return Map.of();
        }
        List<Long> ids = page.stream().map(Product::getId).toList();
        return products.findFirstImages(ids).stream()
                .collect(Collectors.toMap(FirstImage::productId, FirstImage::imageId));
    }

    static ProductSummaryDto toSummary(Product p, UUID thumbnail) {
        Category c = p.getCategory();
        return new ProductSummaryDto(p.getId(), p.getName(), p.getBrand(), new CategoryRef(c.getSlug(), c.getLabel()),
                p.getMrp(), p.getSellingPrice(), p.getStock() > 0, p.getStock(), ImageService.url(thumbnail));
    }

    private static boolean isAdmin(SessionUser viewer) {
        return viewer != null && viewer.role() == Role.ADMIN;
    }

    /** Ids are positive numbers; anything else (for example {@code abc}) simply does not exist (F2-AC19). */
    private static Optional<Long> parseId(String id) {
        if (id == null || id.isEmpty() || id.length() > 18 || !id.chars().allMatch(Character::isDigit)) {
            return Optional.empty();
        }
        return Optional.of(Long.parseLong(id));
    }

    private static ApiException productNotFound() {
        return ApiException.notFound("Product");
    }

    /** Native queries return a UUID column as a UUID, its 16 bytes, or text, depending on the driver. */
    static UUID toUuid(Object value) {
        return switch (value) {
            case null -> null;
            case UUID uuid -> uuid;
            case byte[] bytes when bytes.length == 16 -> {
                ByteBuffer buffer = ByteBuffer.wrap(bytes);
                yield new UUID(buffer.getLong(), buffer.getLong());
            }
            default -> UUID.fromString(value.toString());
        };
    }
}
