package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Append-only audit trail entry for a contract lifecycle event.
 *
 * Collection: contract_history
 *
 * Indexing:
 *   - contractId @Indexed  → fast per-contract timeline (GET /{id}/history)
 *   - timestamp  @Indexed  → fast date-range scans in paginated global history
 *   - Compound index (contractId, timestamp) declared via @CompoundIndex for the
 *     most common query pattern (timeline sorted by time for one contract).
 */
@Document(collection = "contract_history")
@CompoundIndex(name = "contract_time_idx", def = "{'contractId': 1, 'timestamp': 1}")
public class ContractHistory {

    @Id
    private String id; // MongoDB ObjectId string

    @Indexed
    private String contractId; // e.g. "C000001"

    @Indexed
    private String clientId;   // copied from contract at event time

    private String offerId;    // copied from contract at event time

    /**
     * The action that triggered this entry.
     * Values: "created" | "confirmed" | "cancelled" | "removed_from_cart"
     */
    private String action;

    /**
     * The contract status AFTER the action.
     * Values: "pending" | "active" | "annulé" | "removed"
     */
    private String status;

    /** Admin/user login ID that performed the action. Null until JWT auth is added. */
    private String performedBy;

    @Indexed
    private Instant timestamp;

    // ── Self-contained snapshot fields ──────────────────────────────────────
    // Stored so history is meaningful even if the offer/contract is later
    // modified or deleted.

    private BigDecimal snapshotMonthlyPrice; // offer price at time of action
    private LocalDate  snapshotDateStart;    // contract dateStart at time of action
    private LocalDate  snapshotDateEnd;      // contract dateEnd at time of action

    /** Optional free-text annotation (e.g. "removed via admin cart panel"). */
    private String note;

    // ── Constructors ─────────────────────────────────────────────────────────
    public ContractHistory() {
        this.timestamp = Instant.now();
    }

    // ── Getters & Setters ────────────────────────────────────────────────────
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getContractId() { return contractId; }
    public void setContractId(String contractId) { this.contractId = contractId; }

    public String getClientId() { return clientId; }
    public void setClientId(String clientId) { this.clientId = clientId; }

    public String getOfferId() { return offerId; }
    public void setOfferId(String offerId) { this.offerId = offerId; }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getPerformedBy() { return performedBy; }
    public void setPerformedBy(String performedBy) { this.performedBy = performedBy; }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }

    public BigDecimal getSnapshotMonthlyPrice() { return snapshotMonthlyPrice; }
    public void setSnapshotMonthlyPrice(BigDecimal snapshotMonthlyPrice) { this.snapshotMonthlyPrice = snapshotMonthlyPrice; }

    public LocalDate getSnapshotDateStart() { return snapshotDateStart; }
    public void setSnapshotDateStart(LocalDate snapshotDateStart) { this.snapshotDateStart = snapshotDateStart; }

    public LocalDate getSnapshotDateEnd() { return snapshotDateEnd; }
    public void setSnapshotDateEnd(LocalDate snapshotDateEnd) { this.snapshotDateEnd = snapshotDateEnd; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
