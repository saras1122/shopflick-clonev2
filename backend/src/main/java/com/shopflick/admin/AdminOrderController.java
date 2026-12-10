package com.shopflick.admin;

import com.shopflick.auth.SessionUser;
import com.shopflick.common.PageResponse;
import com.shopflick.order.AdminOrderDetailDto;
import com.shopflick.order.AdminOrderSummaryDto;
import com.shopflick.order.OrderAdminService;
import com.shopflick.order.OrderStatus;
import com.shopflick.order.StatusChangeRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** R1–R3 (F9). {@code /api/admin/**} needs the ADMIN role (SecurityConfig). */
@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final OrderAdminService orders;

    public AdminOrderController(OrderAdminService orders) {
        this.orders = orders;
    }

    @GetMapping
    public PageResponse<AdminOrderSummaryDto> list(
            @RequestParam(name = "status", required = false) List<OrderStatus> statuses,
            @RequestParam(required = false) @Size(max = OrderAdminService.MAX_QUERY_LENGTH) String q,
            @RequestParam(defaultValue = "newest") @Pattern(regexp = "newest|oldest") String sort,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "" + OrderAdminService.DEFAULT_PAGE_SIZE) @Min(1)
                    @Max(OrderAdminService.MAX_PAGE_SIZE) int size) {
        return orders.list(statuses == null ? List.of() : statuses, q, "oldest".equals(sort), page, size);
    }

    @GetMapping("/{id}")
    public AdminOrderDetailDto detail(@PathVariable long id) {
        return orders.detail(id);
    }

    @PatchMapping("/{id}/status")
    public AdminOrderDetailDto changeStatus(@AuthenticationPrincipal SessionUser admin, @PathVariable long id,
            @Valid @RequestBody StatusChangeRequest request) {
        return orders.changeStatus(admin.id(), id, request.status(), request.version());
    }
}
