package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;

@Document(collection = "contracts")
public class Contract {

    @Id
    private String id; // C######

    @Indexed
    private String clientId; // CUST########

    private String offerId;

    // "pending" | "active" | "annulé"
    private String status;

    /**
     * True when an admin explicitly removes a pending contract from the cart view.
     * The contract stays status="pending" in the DB but is excluded from
     * GET /api/contracts/pending so it no longer appears in the cart on reload.
     * History action: "removed_from_cart".
     */
    private boolean dismissed = false;

    private LocalDate dateStart; // null if pending
    private LocalDate dateEnd;   // null if active; set when annulé

    private String resourcePhysical;
    private String resourceLogical;

    private Instant createdAt;
    private Instant updatedAt;

    // ── Constructors ────────────────────────────────────────────────────────
    public Contract() {
        this.status = "pending";
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    // ── Getters & Setters ───────────────────────────────────────────────────
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getClientId() { return clientId; }
    public void setClientId(String clientId) { this.clientId = clientId; }

    public String getOfferId() { return offerId; }
    public void setOfferId(String offerId) { this.offerId = offerId; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public LocalDate getDateStart() { return dateStart; }
    public void setDateStart(LocalDate dateStart) { this.dateStart = dateStart; }

    public LocalDate getDateEnd() { return dateEnd; }
    public void setDateEnd(LocalDate dateEnd) { this.dateEnd = dateEnd; }

    public String getResourcePhysical() { return resourcePhysical; }
    public void setResourcePhysical(String resourcePhysical) { this.resourcePhysical = resourcePhysical; }

    public String getResourceLogical() { return resourceLogical; }
    public void setResourceLogical(String resourceLogical) { this.resourceLogical = resourceLogical; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public boolean isDismissed() { return dismissed; }
    public void setDismissed(boolean dismissed) { this.dismissed = dismissed; }
}
