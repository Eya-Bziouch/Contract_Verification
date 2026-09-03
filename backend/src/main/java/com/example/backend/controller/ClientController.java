package com.example.backend.controller;

import com.example.backend.dto.ClientDTO;
import com.example.backend.dto.UpdateClientRequest;
import com.example.backend.model.Client;
import com.example.backend.model.User;
import com.example.backend.repository.ClientRepository;
import com.example.backend.repository.ContractRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.ClientIdGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/clients", "/api/admin/clients"})
public class ClientController {

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private ClientIdGenerator clientIdGenerator;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private UserRepository userRepository;

    // ── Generate a preview ID (for the form) ────────────────────────────────
    @GetMapping("/generate-id")
    public ResponseEntity<?> generateId() {
        String id = clientIdGenerator.generateClientId();
        return ResponseEntity.ok(Map.of("id", id));
    }

    // ── Create client ────────────────────────────────────────────────────────
    @PostMapping("/create")
    public ResponseEntity<?> createClient(@RequestBody Client client) {

        // Validate required common fields
        if (client.getId() == null || client.getId().isBlank())
            return ResponseEntity.badRequest().body(Map.of("message", "ID client requis"));
        if (client.getType() == null || client.getType().isBlank())
            return ResponseEntity.badRequest().body(Map.of("message", "Type client requis"));
        if (client.getEmail() == null || client.getEmail().isBlank())
            return ResponseEntity.badRequest().body(Map.of("message", "Email requis"));

        // Validate password
        if (client.getPassword() == null || client.getPassword().isBlank())
            return ResponseEntity.badRequest().body(Map.of("message", "Mot de passe requis"));
        if (client.getPassword().trim().length() < 6)
            return ResponseEntity.badRequest().body(Map.of("message", "Le mot de passe doit contenir au moins 6 caractères"));

        // Email uniqueness
        if (clientRepository.findByEmail(client.getEmail()).isPresent())
            return ResponseEntity.status(409).body(Map.of("message", "Cet email existe déjà"));

        if ("grand_public".equals(client.getType())) {
            // CIN uniqueness
            if (client.getCin() != null && !client.getCin().isBlank()) {
                if (clientRepository.findByCin(client.getCin()).isPresent())
                    return ResponseEntity.status(409).body(Map.of("message", "Ce CIN existe déjà"));
            }
            // Passport uniqueness
            if (client.getPassport() != null && !client.getPassport().isBlank()) {
                if (clientRepository.findByPassport(client.getPassport()).isPresent())
                    return ResponseEntity.status(409).body(Map.of("message", "Ce passeport existe déjà"));
            }
        }

        if ("entreprise".equals(client.getType())) {
            // Tax number uniqueness
            if (client.getTaxNumber() != null && !client.getTaxNumber().isBlank()) {
                if (clientRepository.findByTaxNumber(client.getTaxNumber()).isPresent())
                    return ResponseEntity.status(409).body(Map.of("message", "Ce matricule fiscal existe déjà"));
            }
        }

        // ID collision check
        if (clientRepository.existsById(client.getId()))
            return ResponseEntity.status(409).body(Map.of("message", "ID client déjà utilisé"));

        // Hash password securely with BCrypt
        client.setPassword(passwordEncoder.encode(client.getPassword().trim()));
        client.setPasswordUpdatedAt(Instant.now());
        if (client.getMustResetPassword() == null) {
            client.setMustResetPassword(false);
        }

        client.setCreatedAt(Instant.now());
        client.setUpdatedAt(Instant.now());
        Client saved = clientRepository.save(client);

        // ── Auto-provision a User record for client portal login ─────────────
        if (userRepository.findByLoginId(saved.getId()) == null) {
            String displayName;
            if ("entreprise".equals(saved.getType())) {
                displayName = saved.getCompanyName() != null && !saved.getCompanyName().isBlank()
                        ? saved.getCompanyName() : saved.getContactPerson();
            } else {
                String first = saved.getFirstname() != null ? saved.getFirstname() : "";
                String last  = saved.getLastname()  != null ? saved.getLastname()  : "";
                displayName  = (first + " " + last).trim();
            }
            if (displayName == null || displayName.isBlank()) displayName = saved.getId();

            User clientUser = new User(
                    saved.getId(),          // loginId = CUST########
                    saved.getPassword(),    // already BCrypt-hashed
                    "CLIENT",
                    saved.getEmail(),
                    displayName
            );
            clientUser.setLinkedClientId(saved.getId());
            userRepository.save(clientUser);
        }

        return ResponseEntity.ok(Map.of(
                "message", "Client créé avec succès",
                "id", saved.getId(),
                "client", new ClientDTO(saved)
        ));
    }

    // ── Get client by ID ─────────────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getClient(@PathVariable String id) {
        return clientRepository.findById(id)
                .map(client -> ResponseEntity.ok(new com.example.backend.dto.ClientDTO(client)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── Update client ────────────────────────────────────────────────────────
    @PatchMapping("/{id}")
    public ResponseEntity<?> updateClient(
            @PathVariable String id,
            @RequestBody com.example.backend.dto.UpdateClientRequest request
    ) {
        Client client = clientRepository.findById(id).orElse(null);
        if (client == null) {
            return ResponseEntity.status(404).body(Map.of("message", "Client non trouvé"));
        }

        String targetType = request.getType() != null && !request.getType().isBlank()
                ? request.getType()
                : client.getType();

        // 1. Email uniqueness check
        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String trimmedEmail = request.getEmail().trim();
            if (clientRepository.findFirstByEmailAndIdNot(trimmedEmail, id).isPresent()) {
                return ResponseEntity.status(409).body(Map.of("message", "Cet email existe déjà", "field", "email"));
            }
            client.setEmail(trimmedEmail);
        }

        if (request.getPhone() != null) {
            client.setPhone(request.getPhone().trim());
        }

        if (request.getAddress() != null) {
            client.setAddress(request.getAddress().trim());
        }

        client.setType(targetType);

        // 2. Type-specific validations & updates
        if ("grand_public".equals(targetType)) {
            // CIN uniqueness
            if ("cin".equalsIgnoreCase(request.getIdType()) || ("cin".equalsIgnoreCase(client.getIdType()) && request.getIdType() == null)) {
                String cin = request.getCin();
                if (cin != null && !cin.isBlank()) {
                    if (clientRepository.findFirstByCinAndIdNot(cin.trim(), id).isPresent()) {
                        return ResponseEntity.status(409).body(Map.of("message", "Ce CIN existe déjà", "field", "cin"));
                    }
                    client.setCin(cin.trim());
                }
                client.setPassport(null);
            }

            // Passport uniqueness
            if ("passport".equalsIgnoreCase(request.getIdType()) || ("passport".equalsIgnoreCase(client.getIdType()) && request.getIdType() == null)) {
                String passport = request.getPassport();
                if (passport != null && !passport.isBlank()) {
                    if (clientRepository.findFirstByPassportAndIdNot(passport.trim(), id).isPresent()) {
                        return ResponseEntity.status(409).body(Map.of("message", "Ce passeport existe déjà", "field", "passport"));
                    }
                    client.setPassport(passport.trim());
                }
                client.setCin(null);
            }

            if (request.getFirstname() != null) client.setFirstname(request.getFirstname().trim());
            if (request.getLastname() != null) client.setLastname(request.getLastname().trim());
            if (request.getDateOfBirth() != null) client.setDateOfBirth(request.getDateOfBirth());
            if (request.getIdType() != null) client.setIdType(request.getIdType());
            if (request.getInfo() != null) client.setInfo(request.getInfo());

            // Clear entreprise specific fields
            client.setCompanyName(null);
            client.setTaxNumber(null);
            client.setWebsite(null);
            client.setContactPerson(null);
            client.setPhoneEnterprise(null);

        } else if ("entreprise".equals(targetType)) {
            // Tax number uniqueness
            if (request.getTaxNumber() != null && !request.getTaxNumber().isBlank()) {
                String tax = request.getTaxNumber().trim();
                if (clientRepository.findFirstByTaxNumberAndIdNot(tax, id).isPresent()) {
                    return ResponseEntity.status(409).body(Map.of("message", "Ce matricule fiscal existe déjà", "field", "taxNumber"));
                }
                client.setTaxNumber(tax);
            }

            // Company name uniqueness
            if (request.getCompanyName() != null && !request.getCompanyName().isBlank()) {
                String comp = request.getCompanyName().trim();
                if (clientRepository.findFirstByCompanyNameAndIdNot(comp, id).isPresent()) {
                    return ResponseEntity.status(409).body(Map.of("message", "Cette raison sociale existe déjà", "field", "companyName"));
                }
                client.setCompanyName(comp);
            }

            if (request.getWebsite() != null) client.setWebsite(request.getWebsite().trim());
            if (request.getContactPerson() != null) client.setContactPerson(request.getContactPerson().trim());
            if (request.getPhoneEnterprise() != null) {
                client.setPhoneEnterprise(request.getPhoneEnterprise().trim());
            } else if (request.getPhone() != null) {
                client.setPhoneEnterprise(request.getPhone().trim());
            }

            // Clear grand public specific fields
            client.setFirstname(null);
            client.setLastname(null);
            client.setDateOfBirth(null);
            client.setCin(null);
            client.setPassport(null);
            client.setIdType(null);
            client.setInfo(null);
        }

        // 3. Password update (optional)
        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            if (request.getPassword().trim().length() < 6) {
                return ResponseEntity.status(400).body(Map.of("message", "Le mot de passe doit contenir au moins 6 caractères", "field", "password"));
            }
            String newHash = passwordEncoder.encode(request.getPassword().trim());
            client.setPassword(newHash);
            client.setPasswordUpdatedAt(Instant.now());

            // Sync password to the linked User record
            User linkedUser = userRepository.findByLoginId(client.getId());
            if (linkedUser != null) {
                linkedUser.setPassword(newHash);
                linkedUser.setUpdatedAt(Instant.now());
                userRepository.save(linkedUser);
            }
        }

        if (request.getMustResetPassword() != null) {
            client.setMustResetPassword(request.getMustResetPassword());
        }

        client.setUpdatedAt(Instant.now());
        Client saved = clientRepository.save(client);

        return ResponseEntity.ok(Map.of(
                "message", "Client mis à jour avec succès",
                "client", new ClientDTO(saved)
        ));
    }

    // ── Get contracts of a client ────────────────────────────────────────────
    @GetMapping("/{id}/contracts")
    public ResponseEntity<?> getClientContracts(@PathVariable String id) {
        if (!clientRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(contractRepository.findByClientId(id));
    }

    // ── Search clients ───────────────────────────────────────────────────────
    @GetMapping("/search")
    public ResponseEntity<?> searchClients(
            @RequestParam(required = false, defaultValue = "") String type,
            @RequestParam(required = false, defaultValue = "") String nom,
            @RequestParam(required = false, defaultValue = "") String prenom,
            @RequestParam(required = false, defaultValue = "") String cin,
            @RequestParam(required = false, defaultValue = "") String passport,
            @RequestParam(required = false, defaultValue = "") String company,
            @RequestParam(required = false, defaultValue = "") String taxNumber
    ) {
        List<Client> results;
        if ("entreprise".equals(type)) {
            results = clientRepository.searchEntreprise(company, taxNumber);
        } else {
            results = clientRepository.searchGrandPublic(nom, prenom, cin, passport);
        }
        return ResponseEntity.ok(results);
    }

    // ── Get all clients ──────────────────────────────────────────────────────
    @GetMapping
    public ResponseEntity<List<Client>> getAllClients() {
        return ResponseEntity.ok(clientRepository.findAll());
    }
}
