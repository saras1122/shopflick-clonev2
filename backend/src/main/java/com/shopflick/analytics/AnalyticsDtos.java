package com.shopflick.analytics;

import java.math.BigDecimal;
import java.util.List;

/** Response bodies of N1–N4 (API_SPEC §6.4). */
public final class AnalyticsDtos {

    private AnalyticsDtos() {
    }

    public record SalesBucket(String label, long orders, long units) {
    }

    public record SalesDto(String range, List<SalesBucket> buckets) {
        public SalesDto {
            buckets = List.copyOf(buckets);
        }
    }

    public record CitySlice(String label, long orders) {
    }

    public record CitiesDto(String range, List<CitySlice> slices) {
        public CitiesDto {
            slices = List.copyOf(slices);
        }
    }

    public record CategorySlice(String label, long units) {
    }

    public record CategoriesDto(String range, List<CategorySlice> slices) {
        public CategoriesDto {
            slices = List.copyOf(slices);
        }
    }

    public record RevenueBucket(String label, BigDecimal revenue) {
    }

    public record RevenueDto(String range, List<RevenueBucket> buckets) {
        public RevenueDto {
            buckets = List.copyOf(buckets);
        }
    }
}
