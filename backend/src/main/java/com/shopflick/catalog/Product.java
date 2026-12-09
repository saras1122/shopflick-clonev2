package com.shopflick.catalog;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** A product in the catalogue. Archived products are hidden from shoppers (F2-AC18). */
@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 100)
    private String brand;

    @Column(length = 4000)
    private String description;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal mrp;

    @Column(name = "selling_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal sellingPrice;

    @Column(nullable = false)
    private int stock;

    @Column(nullable = false)
    private boolean archived;

    /** Image ids in display order; the first one is the thumbnail. */
    @ElementCollection
    @CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
    @OrderColumn(name = "position")
    @Column(name = "image_id", nullable = false)
    private List<UUID> imageIds = new ArrayList<>();

    @Version
    private long version;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Product() {
    }

    public Product(Category category, String name, String brand, String description, BigDecimal mrp,
            BigDecimal sellingPrice, int stock, List<UUID> imageIds, Instant now) {
        this.category = category;
        this.name = name;
        this.brand = brand;
        this.description = description;
        this.mrp = mrp;
        this.sellingPrice = sellingPrice;
        this.stock = stock;
        this.imageIds = new ArrayList<>(imageIds);
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void archive(Instant now) {
        this.archived = true;
        this.updatedAt = now;
    }

    public void unarchive(Instant now) {
        this.archived = false;
        this.updatedAt = now;
    }

    /** An admin edit (P4): every editable field at once; id, archived and createdAt never change here. */
    public void update(Category category, String name, String brand, String description, BigDecimal mrp,
            BigDecimal sellingPrice, int stock, List<UUID> imageIds, Instant now) {
        this.category = category;
        this.name = name;
        this.brand = brand;
        this.description = description;
        this.mrp = mrp;
        this.sellingPrice = sellingPrice;
        this.stock = stock;
        if (!this.imageIds.equals(imageIds)) {
            this.imageIds.clear();
            this.imageIds.addAll(imageIds);
        }
        this.updatedAt = now;
    }

    public Long getId() {
        return id;
    }

    public Category getCategory() {
        return category;
    }

    public String getName() {
        return name;
    }

    public String getBrand() {
        return brand;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getMrp() {
        return mrp;
    }

    public BigDecimal getSellingPrice() {
        return sellingPrice;
    }

    public int getStock() {
        return stock;
    }

    public boolean isArchived() {
        return archived;
    }

    public List<UUID> getImageIds() {
        return List.copyOf(imageIds);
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
}
