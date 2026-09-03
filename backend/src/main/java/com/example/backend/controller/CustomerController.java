package com.example.backend.controller;

import com.example.backend.model.Client;
import com.example.backend.model.Contract;
import com.example.backend.model.User;
import com.example.backend.repository.ClientRepository;
import com.example.backend.repository.ContractRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private ContractRepository contractRepository;

    // ── Helper: resolve loginId from Auth, Header, or Param ───────────────
    private String resolveLoginId(String headerLoginId, String paramLoginId, Authentication auth) {
        if (auth != null && auth.getName() != null
                && !auth.getName().isBlank() && !"anonymousUser".equals(auth.getName())) {
            return auth.getName();
        }
        if (headerLoginId != null && !headerLoginId.isBlank()) return headerLoginId.trim();
        if (paramLoginId  != null && !paramLoginId.isBlank())  return paramLoginId.trim();
        return null;
    }

    // ── Helper: resolve actual clientId from a loginId ───────────────────
    private String resolveClientId(String loginId) {
        // 1. Check User collection first
        User user = userRepository.findByLoginId(loginId);
        if (user == null && loginId.contains("@")) {
            user = userRepository.findByEmail(loginId);
        }
        if (user != null) {
            if (user.getLinkedClientId() != null && !user.getLinkedClientId().isBlank()) {
                return user.getLinkedClientId();
            }
            Optional<Client> byEmail = clientRepository.findByEmail(user.getEmail());
            return byEmail.map(Client::getId).orElse(loginId);
        }

        // 2. Direct Client lookup (migrated clients without User record)
        Optional<Client> direct = clientRepository.findById(loginId);
        if (direct.isEmpty() && loginId.contains("@")) {
            direct = clientRepository.findByEmail(loginId);
        }
        return direct.map(Client::getId).orElse(loginId);
    }

    // ── Get authenticated customer's profile ─────────────────────────────
    @GetMapping("/profile")
    public ResponseEntity<?> getCustomerProfile(
            @RequestHeader(value = "X-Login-Id", required = false) String headerLoginId,
            @RequestHeader(value = "X-Role",     required = false) String headerRole,
            @RequestParam (value = "loginId",    required = false) String paramLoginId,
            Authentication auth
    ) {
        String loginId = resolveLoginId(headerLoginId, paramLoginId, auth);
        if (loginId == null) return ResponseEntity.status(401).body(Map.of("message", "Non authentifié"));

        String clientId = resolveClientId(loginId);

        return clientRepository.findById(clientId)
                .map(client -> ResponseEntity.ok((Object) client))
                .orElseGet(() -> ResponseEntity.status(404).body(Map.of("message", "Client introuvable")));
    }

    // ── Get authenticated customer's contracts ───────────────────────────
    @GetMapping("/contracts")
    public ResponseEntity<?> getCustomerContracts(
            @RequestHeader(value = "X-Login-Id", required = false) String headerLoginId,
            @RequestHeader(value = "X-Role",     required = false) String headerRole,
            @RequestParam (value = "loginId",    required = false) String paramLoginId,
            Authentication auth
    ) {
        String loginId = resolveLoginId(headerLoginId, paramLoginId, auth);
        if (loginId == null) return ResponseEntity.status(401).body(Map.of("message", "Non authentifié"));

        // Always resolve clientId server-side — never trust a client-supplied filter
        String clientId = resolveClientId(loginId);

        List<Contract> contracts = contractRepository.findByClientId(clientId);
        return ResponseEntity.ok(contracts);
    }
}
