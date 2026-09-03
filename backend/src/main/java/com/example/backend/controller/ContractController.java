package com.example.backend.controller;

import com.example.backend.model.Contract;
import com.example.backend.model.ContractHistory;
import com.example.backend.model.Offer;
import com.example.backend.repository.ClientRepository;
import com.example.backend.repository.ContractHistoryRepository;
import com.example.backend.repository.ContractRepository;
import com.example.backend.repository.OfferRepository;
import com.example.backend.service.ContractHistoryService;
import com.example.backend.service.ContractIdGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import com.mongodb.client.result.UpdateResult;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping({"/api/contracts", "/api/admin/contracts"})
public class ContractController {

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private OfferRepository offerRepository;

    @Autowired
    private ContractIdGenerator contractIdGenerator;

    @Autowired
    private MongoTemplate mongoTemplate;

    @Autowired
    private ContractHistoryService historyService;

    @Autowired
    private ContractHistoryRepository contractHistoryRepository;

    // ── Generate a preview ID ─────────────────────────────────────────────
    @GetMapping("/generate-id")
    public ResponseEntity<?> generateId() {
        String id = contractIdGenerator.generateContractId();
        return ResponseEntity.ok(Map.of("id", id));
    }

    // ── Create contract ───────────────────────────────────────────────────
    @PostMapping("/create")
    public ResponseEntity<?> createContract(
            @RequestHeader(value = "X-Role", required = false) String role,
            @RequestBody Contract contract) {
        if ("CLIENT".equalsIgnoreCase(role) || "CUSTOMER".equalsIgnoreCase(role))
            return ResponseEntity.status(403).body(Map.of("message", "Accès refusé"));

        if (contract.getId() == null || contract.getId().isBlank())
            return ResponseEntity.badRequest().body(Map.of("message", "Code contrat requis"));
        if (contract.getClientId() == null || contract.getClientId().isBlank())
            return ResponseEntity.badRequest().body(Map.of("message", "Client requis"));
        if (contract.getOfferId() == null || contract.getOfferId().isBlank())
            return ResponseEntity.badRequest().body(Map.of("message", "Offre requise"));

        // Client must exist
        if (!clientRepository.existsById(contract.getClientId()))
            return ResponseEntity.status(404).body(Map.of("message", "Client introuvable"));

        // Offer must exist and be active
        Optional<Offer> offer = offerRepository.findById(contract.getOfferId());
        if (offer.isEmpty() || !offer.get().isActive())
            return ResponseEntity.status(409).body(Map.of("message", "Offre non disponible"));

        // Contract ID collision
        if (contractRepository.existsById(contract.getId()))
            return ResponseEntity.status(409).body(Map.of("message", "Code contrat déjà utilisé"));

        // Force defaults for new contract
        contract.setStatus("pending");
        contract.setDismissed(false);
        contract.setDateStart(null);
        contract.setDateEnd(null);
        contract.setCreatedAt(Instant.now());
        contract.setUpdatedAt(Instant.now());

        contractRepository.save(contract);

        // ── Audit: log creation event ─────────────────────────────────────
        historyService.record(contract, "created", "pending",
                offer.get().getMonthlyPrice(), null, null);

        // Return full contract with offer details
        Map<String, Object> response = Map.of(
                "message", "Contrat créé et ajouté au panier",
                "contract", contract,
                "offer", offer.get()
        );
        return ResponseEntity.ok(response);
    }

    // ── Get contracts for a client ─────────────────────────────────────────
    @GetMapping("/client/{clientId}")
    public ResponseEntity<?> getContractsByClient(@PathVariable String clientId) {
        if (!clientRepository.existsById(clientId))
            return ResponseEntity.status(404).body(Map.of("message", "Client introuvable"));

        List<Contract> contracts = contractRepository.findByClientId(clientId);
        return ResponseEntity.ok(contracts);
    }

    // ── Get all pending contracts (for cart) — excludes dismissed ─────────
    @GetMapping("/pending")
    public ResponseEntity<List<Contract>> getPendingContracts() {
        return ResponseEntity.ok(contractRepository.findByStatusAndDismissedFalse("pending"));
    }

    // ── Activate / Confirm contract (pending → active) ──────────────────────
    @PatchMapping({"/{id}/activate", "/{id}/confirm"})
    public ResponseEntity<?> activateContract(
            @RequestHeader(value = "X-Role", required = false) String role,
            @PathVariable String id) {
        if ("CLIENT".equalsIgnoreCase(role) || "CUSTOMER".equalsIgnoreCase(role))
            return ResponseEntity.status(403).body(Map.of("message", "Accès refusé"));
        return contractRepository.findById(id).map(contract -> {
            if (!"pending".equals(contract.getStatus()))
                return ResponseEntity.badRequest().body(
                        (Object) Map.of("message", "Seul un contrat en attente peut être activé"));

            contract.setStatus("active");
            contract.setDateStart(LocalDate.now());
            contract.setDateEnd(null);
            contract.setUpdatedAt(Instant.now());
            contractRepository.save(contract);

            // ── Audit: log confirmation event ─────────────────────────────
            historyService.record(contract, "confirmed", "active", null, null, null);

            // Atomically increment the linked offer's enrolledCount
            if (contract.getOfferId() != null && !contract.getOfferId().isBlank()) {
                try {
                    Query query = new Query(Criteria.where("_id").is(contract.getOfferId()));
                    Update update = new Update().inc("enrolledCount", 1);
                    UpdateResult result = mongoTemplate.updateFirst(query, update, Offer.class);
                    if (result.getMatchedCount() == 0) {
                        System.err.println("WARNING: Offer ID " + contract.getOfferId() + " not found during confirmation increment.");
                    }
                } catch (Exception e) {
                    System.err.println("WARNING: Error incrementing enrolledCount for offer " + contract.getOfferId() + ": " + e.getMessage());
                }
            }

            return ResponseEntity.ok((Object) Map.of(
                    "message", "Contrat confirmé et activé",
                    "contract", contract
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ── Cancel contract (→ annulé) ────────────────────────────────────────
    @PatchMapping("/{id}/cancel")
    public ResponseEntity<?> cancelContract(
            @RequestHeader(value = "X-Role", required = false) String role,
            @PathVariable String id) {
        if ("CLIENT".equalsIgnoreCase(role) || "CUSTOMER".equalsIgnoreCase(role))
            return ResponseEntity.status(403).body(Map.of("message", "Accès refusé"));
        return contractRepository.findById(id).map(contract -> {
            if ("annulé".equals(contract.getStatus()) || "cancelled".equals(contract.getStatus()))
                return ResponseEntity.badRequest().body(
                        (Object) Map.of("message", "Ce contrat est déjà annulé"));

            boolean wasActive = "active".equalsIgnoreCase(contract.getStatus()) || "confirmed".equalsIgnoreCase(contract.getStatus());

            // If it was never activated, set dateStart to today as well
            if (contract.getDateStart() == null) {
                contract.setDateStart(LocalDate.now());
            }
            contract.setStatus("annulé");
            contract.setDateEnd(LocalDate.now());
            contract.setUpdatedAt(Instant.now());
            contractRepository.save(contract);

            // ── Audit: log cancellation event ─────────────────────────────
            historyService.record(contract, "cancelled", "annulé", null, null, null);

            // If it was confirmed/active, atomically decrement enrolledCount (never below 0)
            if (wasActive && contract.getOfferId() != null && !contract.getOfferId().isBlank()) {
                try {
                    Query query = new Query(Criteria.where("_id").is(contract.getOfferId()).and("enrolledCount").gt(0));
                    Update update = new Update().inc("enrolledCount", -1);
                    UpdateResult result = mongoTemplate.updateFirst(query, update, Offer.class);
                    if (result.getMatchedCount() == 0) {
                        // Guard against negative counts or missing field
                        Query ensureQuery = new Query(Criteria.where("_id").is(contract.getOfferId()));
                        mongoTemplate.updateFirst(ensureQuery, new Update().set("enrolledCount", 0), Offer.class);
                    }
                } catch (Exception e) {
                    System.err.println("WARNING: Error decrementing enrolledCount for offer " + contract.getOfferId() + ": " + e.getMessage());
                }
            }

            return ResponseEntity.ok((Object) Map.of(
                    "message", "Contrat annulé",
                    "contract", contract
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ── Dismiss contract from cart (pending stays pending, but hidden) ─────
    // This replaces the frontend-only remove-from-cart behaviour.
    // The contract is NOT deleted and NOT status-changed; it is flagged
    // dismissed=true so it no longer appears in GET /pending.
    // A history entry is always written so the removal is permanently recorded.
    @PatchMapping("/{id}/dismiss")
    public ResponseEntity<?> dismissContract(
            @RequestHeader(value = "X-Role", required = false) String role,
            @PathVariable String id) {
        if ("CLIENT".equalsIgnoreCase(role) || "CUSTOMER".equalsIgnoreCase(role))
            return ResponseEntity.status(403).body(Map.of("message", "Accès refusé"));
        return contractRepository.findById(id).map(contract -> {
            if (!"pending".equals(contract.getStatus()))
                return ResponseEntity.badRequest().body(
                        (Object) Map.of("message", "Seul un contrat en attente peut être retiré du panier"));

            if (contract.isDismissed())
                return ResponseEntity.badRequest().body(
                        (Object) Map.of("message", "Ce contrat a déjà été retiré du panier"));

            contract.setDismissed(true);
            contract.setUpdatedAt(Instant.now());
            contractRepository.save(contract);

            // ── Audit: log cart-removal event (always, unconditionally) ───
            historyService.record(contract, "removed_from_cart", "removed",
                    null, null, "removed via admin cart panel");

            return ResponseEntity.ok((Object) Map.of(
                    "message", "Contrat retiré du panier",
                    "contractId", id
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ── Get single contract ───────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getContract(@PathVariable String id) {
        return contractRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ── Contract status overview (for dashboard donut chart) ──────────────
    @GetMapping("/status-overview")
    public ResponseEntity<?> getStatusOverview() {
        List<Contract> all = contractRepository.findAll();

        long pending   = all.stream().filter(c -> "pending".equalsIgnoreCase(c.getStatus())).count();
        long active    = all.stream().filter(c -> "active".equalsIgnoreCase(c.getStatus())).count();
        // backend stores "annulé"; map to "cancelled" for the frontend
        long cancelled = all.stream().filter(c ->
                "annulé".equalsIgnoreCase(c.getStatus()) ||
                "cancelled".equalsIgnoreCase(c.getStatus()) ||
                "cancel".equalsIgnoreCase(c.getStatus())
        ).count();

        return ResponseEntity.ok(Map.of(
                "pending",   pending,
                "active",    active,
                "cancelled", cancelled,
                "total",     pending + active + cancelled
        ));
    }

    // ────────────────────────────────────────────────────────────────────────
    // HISTORY ENDPOINTS
    // ────────────────────────────────────────────────────────────────────────

    /**
     * GET /api/contracts/{id}/history
     * Full chronological audit trail for a single contract.
     */
    @GetMapping("/{id}/history")
    public ResponseEntity<?> getContractHistory(@PathVariable String id) {
        List<ContractHistory> timeline =
                contractHistoryRepository.findByContractIdOrderByTimestampAsc(id);
        return ResponseEntity.ok(timeline);
    }

    /**
     * GET /api/contracts/history
     * Paginated, filterable global audit log.
     *
     * Query params (all optional):
     *   page        int     default 0
     *   size        int     default 20
     *   contractId  String  filter by contract
     *   clientId    String  filter by client
     *   action      String  filter by action ("created"|"confirmed"|"cancelled"|"removed_from_cart")
     *   status      String  filter by status after action
     *   from        String  ISO-8601 instant lower bound (inclusive)
     *   to          String  ISO-8601 instant upper bound (exclusive)
     */
    @GetMapping("/history")
    public ResponseEntity<?> getHistory(
            @RequestParam(defaultValue = "0")  int    page,
            @RequestParam(defaultValue = "20") int    size,
            @RequestParam(required = false)    String contractId,
            @RequestParam(required = false)    String clientId,
            @RequestParam(required = false)    String action,
            @RequestParam(required = false)    String status,
            @RequestParam(required = false)    String from,
            @RequestParam(required = false)    String to
    ) {
        // Build a Criteria chain for optional filters
        Criteria criteria = new Criteria();

        if (contractId != null && !contractId.isBlank())
            criteria = criteria.and("contractId").is(contractId);

        if (clientId != null && !clientId.isBlank())
            criteria = criteria.and("clientId").is(clientId);

        if (action != null && !action.isBlank())
            criteria = criteria.and("action").is(action);

        if (status != null && !status.isBlank())
            criteria = criteria.and("status").is(status);

        if (from != null && !from.isBlank()) {
            try {
                Instant fromInstant = Instant.parse(from);
                if (to != null && !to.isBlank()) {
                    Instant toInstant = Instant.parse(to);
                    criteria = criteria.and("timestamp").gte(fromInstant).lt(toInstant);
                } else {
                    criteria = criteria.and("timestamp").gte(fromInstant);
                }
            } catch (Exception ignored) {
                // ignore bad date formats — return unfiltered
            }
        } else if (to != null && !to.isBlank()) {
            try {
                criteria = criteria.and("timestamp").lt(Instant.parse(to));
            } catch (Exception ignored) {}
        }

        Query query = new Query(criteria)
                .with(Sort.by(Sort.Direction.DESC, "timestamp"));

        // Count total matching documents for pagination metadata
        long total = mongoTemplate.count(query, ContractHistory.class, "contract_history");

        // Apply pagination
        query.skip((long) page * size).limit(size);
        List<ContractHistory> content = mongoTemplate.find(query, ContractHistory.class, "contract_history");

        int totalPages = (int) Math.ceil((double) total / size);

        return ResponseEntity.ok(Map.of(
                "content",       content,
                "totalElements", total,
                "totalPages",    totalPages,
                "page",          page,
                "size",          size
        ));
    }
}
