package com.example.backend.controller;

import com.example.backend.model.Offer;
import com.example.backend.repository.ContractRepository;
import com.example.backend.repository.OfferRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/offers", "/api/admin/offers"})
public class OfferController {

    @Autowired
    private OfferRepository offerRepository;

    @Autowired
    private ContractRepository contractRepository;

    // ── Get all active offers (public) ──────────────────────────────────────
    @GetMapping
    public ResponseEntity<List<Offer>> getAllOffers(@RequestParam(required = false) Boolean isActive) {
        if (Boolean.FALSE.equals(isActive)) {
            return ResponseEntity.ok(offerRepository.findAll());
        }
        return ResponseEntity.ok(offerRepository.findByIsActiveTrue());
    }

    // ── Get offers by type (mobile | internet) ─────────────────────────────
    @GetMapping("/type/{type}")
    public ResponseEntity<List<Offer>> getOffersByType(@PathVariable String type) {
        return ResponseEntity.ok(offerRepository.findByTypeAndIsActiveTrue(type));
    }

    // ── Get single offer ───────────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getOffer(@PathVariable String id) {
        return offerRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ── Admin: Create offer ────────────────────────────────────────────────
    @PostMapping("/create")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createOffer(@RequestBody Offer offer) {
        if (offer.getName() == null || offer.getName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nom de l'offre requis"));
        }
        if (offer.getType() == null || offer.getType().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Type d'offre requis (mobile ou internet)"));
        }
        offer.setCreatedAt(Instant.now());
        offer.setActive(true);
        offerRepository.save(offer);
        return ResponseEntity.ok(Map.of("message", "Offre créée avec succès", "offer", offer));
    }

    // ── Admin: Update offer ────────────────────────────────────────────────
    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateOffer(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        return offerRepository.findById(id).map(offer -> {
            if (updates.containsKey("name")) offer.setName((String) updates.get("name"));
            if (updates.containsKey("type")) offer.setType((String) updates.get("type"));
            if (updates.containsKey("category")) offer.setCategory((String) updates.get("category"));
            if (updates.containsKey("description")) offer.setDescription((String) updates.get("description"));
            if (updates.containsKey("monthlyPrice")) {
                Object price = updates.get("monthlyPrice");
                if (price instanceof Number) {
                    offer.setMonthlyPrice(java.math.BigDecimal.valueOf(((Number) price).doubleValue()));
                }
            }
            if (updates.containsKey("isActive")) offer.setActive((Boolean) updates.get("isActive"));
            offerRepository.save(offer);
            return ResponseEntity.ok(Map.of("message", "Offre mise à jour", "offer", offer));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ── Admin: Delete offer ────────────────────────────────────────────────
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteOffer(@PathVariable String id) {
        if (!offerRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        offerRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Offre supprimée"));
    }

    // ── Maintenance: Recalculate enrolledCount for all offers ─────────────
    @PostMapping("/recalculate-enrolled")
    public ResponseEntity<?> recalculateEnrolledCounts() {
        List<Offer> allOffers = offerRepository.findAll();
        List<com.example.backend.model.Contract> allContracts = contractRepository.findAll();

        Map<String, Long> counts = new java.util.HashMap<>();
        for (com.example.backend.model.Contract c : allContracts) {
            if ("active".equalsIgnoreCase(c.getStatus()) || "confirmed".equalsIgnoreCase(c.getStatus())) {
                if (c.getOfferId() != null) {
                    counts.put(c.getOfferId(), counts.getOrDefault(c.getOfferId(), 0L) + 1);
                }
            }
        }

        int updated = 0;
        for (Offer o : allOffers) {
            long count = counts.getOrDefault(o.getId(), 0L);
            o.setEnrolledCount(count);
            offerRepository.save(o);
            updated++;
        }

        return ResponseEntity.ok(Map.of(
                "message", "Recalculation completed successfully",
                "offersUpdated", updated,
                "countsByOfferId", counts
        ));
    }
}
