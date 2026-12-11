package com.shopflick.catalog;

import com.shopflick.auth.SessionUser;
import com.shopflick.common.PageResponse;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** C1–C4: the public catalogue (API_SPEC §3). Guests and shoppers see active products only. */
@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalog;

    public CatalogController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return catalog.categories();
    }

    @GetMapping("/products")
    public PageResponse<ProductSummaryDto> products(
            @RequestParam(required = false) List<String> category,
            @RequestParam(required = false) @Size(max = CatalogService.MAX_QUERY_LENGTH) String q,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "" + CatalogService.DEFAULT_PAGE_SIZE) @Min(1)
                    @Max(CatalogService.MAX_PAGE_SIZE) int size,
            @RequestParam(required = false) @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal minPrice,
            @RequestParam(required = false) @DecimalMin("0") @Digits(integer = 10, fraction = 2) BigDecimal maxPrice,
            // Read as text: Spring's boolean conversion would also accept yes/on/1 (F14-AC4).
            @RequestParam(required = false) @Pattern(regexp = "(true|false)?", message = "must be true or false")
                    String inStock) {
        return catalog.search(new ProductQuery(category, q, sort, page, size, minPrice, maxPrice,
                "true".equals(inStock)));
    }

    @GetMapping("/products/{id}")
    public ProductDetailDto product(@PathVariable String id, @AuthenticationPrincipal SessionUser viewer) {
        return catalog.product(id, viewer);
    }

    @GetMapping("/products/{id}/recommendations")
    public List<ProductSummaryDto> recommendations(@PathVariable String id,
            @RequestParam(defaultValue = "" + CatalogService.DEFAULT_RECOMMENDATIONS) @Min(1)
                    @Max(CatalogService.MAX_RECOMMENDATIONS) int limit,
            @AuthenticationPrincipal SessionUser viewer) {
        return catalog.recommendations(id, limit, viewer);
    }
}
