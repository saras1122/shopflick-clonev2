package com.shopflick.order;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * A placed order (F5, F6, ADR-0004): shipping details and amounts as they were at checkout, its items
 * and its status history. Named {@code ShopOrder} in JPQL because {@code ORDER} is a keyword.
 */
@Entity(name = "ShopOrder")
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_number", nullable = false, updatable = false, length = 20)
    private String number;

    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private OrderStatus status;

    @Embedded
    private Shipping shipping;

    @Column(name = "item_count", nullable = false, updatable = false)
    private int itemCount;

    @Column(nullable = false, updatable = false)
    private BigDecimal subtotal;

    @Column(nullable = false, updatable = false)
    private BigDecimal fee;

    @Column(name = "fee_label", nullable = false, updatable = false, length = 40)
    private String feeLabel;

    @Column(nullable = false, updatable = false)
    private BigDecimal total;

    @Column(name = "estimated_delivery", nullable = false, updatable = false)
    private LocalDate estimatedDelivery;

    @Version
    private long version;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
    @OrderBy("changedAt, id")
    private List<OrderStatusHistory> history = new ArrayList<>();

    protected Order() {
    }

    /** A new PENDING order, with the first history row (F5-AC9). */
    Order(String number, Long userId, Shipping shipping, PricingPolicy.Pricing pricing, String feeLabel,
            LocalDate estimatedDelivery, List<OrderItem> items, Instant now) {
        this.number = number;
        this.userId = userId;
        this.status = OrderStatus.PENDING;
        this.shipping = shipping;
        this.itemCount = pricing.itemCount();
        this.subtotal = pricing.subtotal();
        this.fee = pricing.fee();
        this.feeLabel = feeLabel;
        this.total = pricing.total();
        this.estimatedDelivery = estimatedDelivery;
        this.createdAt = now;
        this.updatedAt = now;
        for (OrderItem item : items) {
            item.attachTo(this);
            this.items.add(item);
        }
        this.history.add(new OrderStatusHistory(this, null, OrderStatus.PENDING, Actor.SHOPPER, userId, now));
    }

    /** Moves to {@code to} and records who did it. The caller has checked {@link OrderStatusPolicy}. */
    void changeStatus(OrderStatus to, Actor actor, Long actorUserId, Instant now) {
        history.add(new OrderStatusHistory(this, status, to, actor, actorUserId, now));
        this.status = to;
        this.updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public String getNumber() {
        return number;
    }

    public Long getUserId() {
        return userId;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public Shipping getShipping() {
        return shipping;
    }

    public int getItemCount() {
        return itemCount;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public BigDecimal getFee() {
        return fee;
    }

    public String getFeeLabel() {
        return feeLabel;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public LocalDate getEstimatedDelivery() {
        return estimatedDelivery;
    }

    public long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public List<OrderItem> getItems() {
        return List.copyOf(items);
    }

    public List<OrderStatusHistory> getHistory() {
        return List.copyOf(history);
    }
}
