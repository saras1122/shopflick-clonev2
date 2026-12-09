package com.shopflick.admin;

import com.shopflick.analytics.AnalyticsDtos.CategoriesDto;
import com.shopflick.analytics.AnalyticsDtos.CitiesDto;
import com.shopflick.analytics.AnalyticsDtos.RevenueDto;
import com.shopflick.analytics.AnalyticsDtos.SalesDto;
import com.shopflick.analytics.AnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** N1–N4 (F10). {@code /api/admin/**} needs the ADMIN role (SecurityConfig). */
@RestController
@RequestMapping("/api/admin/analytics")
public class AdminAnalyticsController {

    private final AnalyticsService analytics;

    public AdminAnalyticsController(AnalyticsService analytics) {
        this.analytics = analytics;
    }

    @GetMapping("/sales")
    public SalesDto sales(@RequestParam(defaultValue = "7d") String range) {
        return analytics.sales(range);
    }

    @GetMapping("/cities")
    public CitiesDto cities(@RequestParam(defaultValue = "7d") String range) {
        return analytics.cities(range);
    }

    @GetMapping("/categories")
    public CategoriesDto categories(@RequestParam(defaultValue = "7d") String range) {
        return analytics.categories(range);
    }

    @GetMapping("/revenue")
    public RevenueDto revenue(@RequestParam(defaultValue = "7d") String range) {
        return analytics.revenue(range);
    }
}
