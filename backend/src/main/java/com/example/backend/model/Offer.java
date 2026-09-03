package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "offers")
public class Offer {

    @Id
    private String id;

    private String name;

    // "mobile" | "internet"
    private String type;

    // "prepayee" | "postpayee" | "darbox" | "flybox" | "airbox" | "fibre" | "sim_data" | "maxbox"
    private String category;

    private String description;

    private BigDecimal monthlyPrice;

    private boolean isActive;

    private long enrolledCount = 0;

    private Instant createdAt;

    // ── Constructors ────────────────────────────────────────────────────────
    public Offer() {
        this.createdAt = Instant.now();
        this.isActive = true;
        this.enrolledCount = 0;
    }

    public Offer(String name, String type, String description, BigDecimal monthlyPrice) {
        this();
        this.name = name;
        this.type = type;
        this.description = description;
        this.monthlyPrice = monthlyPrice;
    }

    public Offer(String name, String type, String category, String description, BigDecimal monthlyPrice) {
        this();
        this.name = name;
        this.type = type;
        this.category = category;
        this.description = description;
        this.monthlyPrice = monthlyPrice;
    }

    // ── Getters & Setters ───────────────────────────────────────────────────
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public BigDecimal getMonthlyPrice() { return monthlyPrice; }
    public void setMonthlyPrice(BigDecimal monthlyPrice) { this.monthlyPrice = monthlyPrice; }

    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }

    public long getEnrolledCount() { return enrolledCount; }
    public void setEnrolledCount(long enrolledCount) { this.enrolledCount = enrolledCount; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
