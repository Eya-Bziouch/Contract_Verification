package com.example.backend.service;

import com.example.backend.model.Contract;
import com.example.backend.model.ContractHistory;
import com.example.backend.repository.ContractHistoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Centralises writes to the contract_history collection so
 * ContractController does not have to build the document inline.
 *
 * This is intentionally a thin, non-transactional write-through layer.
 * History entries are best-effort: if the save fails we log a warning
 * but do NOT roll back the parent contract operation.
 */
@Service
public class ContractHistoryService {

    @Autowired
    private ContractHistoryRepository historyRepository;

    /**
     * Appends one history entry for the given lifecycle event.
     *
     * @param contract     The contract after the state change.
     * @param action       One of: "created", "confirmed", "cancelled", "removed_from_cart"
     * @param statusAfter  The contract's logical status after this action
     *                     (e.g. "pending", "active", "annulé", "removed").
     * @param snapshotPrice Optional monthly price snapshot from the linked offer (may be null).
     * @param performedBy  Login ID of the user who triggered the action (null until JWT added).
     * @param note         Optional free-text annotation.
     * @return The saved ContractHistory document.
     */
    public ContractHistory record(Contract contract,
                                  String action,
                                  String statusAfter,
                                  BigDecimal snapshotPrice,
                                  String performedBy,
                                  String note) {
        try {
            ContractHistory entry = new ContractHistory();
            entry.setContractId(contract.getId());
            entry.setClientId(contract.getClientId());
            entry.setOfferId(contract.getOfferId());
            entry.setAction(action);
            entry.setStatus(statusAfter);
            entry.setPerformedBy(performedBy);
            entry.setTimestamp(Instant.now());
            entry.setSnapshotMonthlyPrice(snapshotPrice);
            entry.setSnapshotDateStart(contract.getDateStart());
            entry.setSnapshotDateEnd(contract.getDateEnd());
            entry.setNote(note);

            return historyRepository.save(entry);
        } catch (Exception e) {
            System.err.println("WARNING: Failed to write contract history entry for contract "
                    + contract.getId() + " action=" + action + ": " + e.getMessage());
            return null;
        }
    }
}
