package com.shopflick.order;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

/**
 * One line of an order, as it was at purchase (F5-AC12, F6-AC5): later changes to the product's
 * name, category, images or price never change it.
 */
@Entity
@Table(name = "order_items")
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, updatable = false)
    private Order order;

    @Column(name = "product_id", nullable = false, updatable = false)
    private Long productId;

    @Column(name = "product_name", nullable = false, updatable = false, length = 200)
    private String productName;

    @Column(name = "category_slug", nullable = false, updatable = false, length = 50)
    private String categorySlug;

    @Column(name = "image_id", updatable = false)
    private UUID imageId;

    @Column(name = "unit_price", nullable = false, updatable = false)
    private BigDecimal unitPrice;

    @Column(nullable = false, updatable = false)
    private int quantity;

    @Column(name = "line_total", nullable = false, updatable = false)
    private BigDecimal lineTotal;

    protected OrderItem() {
    }

    OrderItem(Long productId, String productName, String categorySlug, UUID imageId, BigDecimal unitPrice, int quantity) {
        this.productId = productId;
        this.productName = productName;
        this.categorySlug = categorySlug;
        this.imageId = imageId;
        this.unitPrice = unitPrice;
        this.quantity = quantity;
        this.lineTotal = PricingPolicy.lineTotal(unitPrice, quantity);
    }

    void attachTo(Order order) {
        this.order = order;
    }

    public Long getId() {
        return id;
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public String getCategorySlug() {
        return categorySlug;
    }

    public UUID getImageId() {
        return imageId;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public int getQuantity() {
        return quantity;
    }

    public BigDecimal getLineTotal() {
        return lineTotal;
    }

    Long getOrderId() {
        return order.getId();
    }
}
