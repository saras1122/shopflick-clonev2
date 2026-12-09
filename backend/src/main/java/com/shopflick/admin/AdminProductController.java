package com.shopflick.admin;

import com.shopflick.catalog.AdminProductDto;
import com.shopflick.catalog.ProductAdminService;
import com.shopflick.catalog.ProductRequest;
import com.shopflick.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.net.URI;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** P1–P6 (F8). {@code /api/admin/**} needs the ADMIN role (SecurityConfig). */
@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

    private final ProductAdminService products;

    public AdminProductController(ProductAdminService products) {
        this.products = products;
    }

    @GetMapping
    public PageResponse<AdminProductDto> list(
            @RequestParam(required = false) @Size(max = ProductAdminService.MAX_QUERY_LENGTH) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Boolean archived,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "" + ProductAdminService.DEFAULT_PAGE_SIZE) @Min(1)
                    @Max(ProductAdminService.MAX_PAGE_SIZE) int size) {
        return products.list(q, category, archived, page, size);
    }

    @GetMapping("/{id}")
    public AdminProductDto get(@PathVariable long id) {
        return products.get(id);
    }

    @PostMapping
    public ResponseEntity<AdminProductDto> create(@Valid @RequestBody ProductRequest request) {
        AdminProductDto product = products.create(request);
        return ResponseEntity.created(URI.create("/api/admin/products/" + product.id())).body(product);
    }

    @PutMapping("/{id}")
    public AdminProductDto update(@PathVariable long id, @Valid @RequestBody ProductRequest request) {
        return products.update(id, request);
    }

    @PostMapping("/{id}/archive")
    public AdminProductDto archive(@PathVariable long id) {
        return products.archive(id);
    }

    @PostMapping("/{id}/unarchive")
    public AdminProductDto unarchive(@PathVariable long id) {
        return products.unarchive(id);
    }
}
