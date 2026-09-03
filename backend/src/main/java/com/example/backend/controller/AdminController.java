package com.example.backend.controller;

import com.example.backend.dto.CreateCustomerRequest;
import com.example.backend.dto.CreateResponse;
import com.example.backend.model.Client;
import com.example.backend.model.User;
import com.example.backend.repository.ClientRepository;
import com.example.backend.repository.UserRepository;
import com.example.backend.service.LoginIdGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private LoginIdGenerator loginIdGenerator;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostMapping("/create-customer")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createCustomer(@RequestBody CreateCustomerRequest request) {

        if (request.getEmail() == null || request.getEmail().isEmpty()) {
            return ResponseEntity
                    .status(400)
                    .body(new CreateResponse("Email is required", false));
        }

        if (request.getPassword() == null || request.getPassword().isEmpty()) {
            return ResponseEntity
                    .status(400)
                    .body(new CreateResponse("Password is required", false));
        }

        User existingUser = userRepository.findByEmail(request.getEmail());
        if (existingUser != null) {
            return ResponseEntity
                    .status(400)
                    .body(new CreateResponse("Email already exists", false));
        }

        String generatedLoginId = loginIdGenerator.generateCustomerLoginId();

        User customer = new User();
        customer.setLoginId(generatedLoginId);
        customer.setEmail(request.getEmail());
        customer.setPassword(passwordEncoder.encode(request.getPassword()));
        customer.setName(request.getName());
        customer.setRole("CUSTOMER");
        customer.setIsActive(true);

        userRepository.save(customer);

        return ResponseEntity.ok(new CreateResponse(
                "Customer created successfully",
                generatedLoginId
        ));
    }

    @PostMapping("/users/create")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createUser(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String password = request.get("password");
        String name = request.get("name");
        String role = request.getOrDefault("role", "CUSTOMER");
        String linkedClientId = request.get("linkedClientId");
        String customLoginId = request.get("loginId");

        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email requis"));
        }
        if (password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Mot de passe requis"));
        }
        if (userRepository.findByEmail(email) != null) {
            return ResponseEntity.status(409).body(Map.of("message", "Cet email existe déjà"));
        }

        String loginId;
        if (customLoginId != null && !customLoginId.isBlank()) {
            if (userRepository.findByLoginId(customLoginId) != null) {
                return ResponseEntity.status(409).body(Map.of("message", "Cet identifiant existe déjà"));
            }
            loginId = customLoginId;
        } else {
            loginId = "ADMIN".equalsIgnoreCase(role)
                    ? loginIdGenerator.generateAdminLoginId()
                    : loginIdGenerator.generateCustomerLoginId();
        }

        User user = new User();
        user.setLoginId(loginId);
        user.setEmail(email);
        user.setName(name);
        user.setRole(role.toUpperCase());
        user.setPassword(passwordEncoder.encode(password));
        user.setLinkedClientId(linkedClientId);
        user.setIsActive(true);
        user.setCreatedAt(Instant.now());
        user.setUpdatedAt(Instant.now());

        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Utilisateur créé avec succès",
                "loginId", loginId,
                "user", user
        ));
    }

    @PatchMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateUser(@PathVariable String id, @RequestBody Map<String, Object> updates) {
        return userRepository.findById(id).map(user -> {
            if (updates.containsKey("name")) user.setName((String) updates.get("name"));
            if (updates.containsKey("email")) user.setEmail((String) updates.get("email"));
            if (updates.containsKey("role")) user.setRole(((String) updates.get("role")).toUpperCase());
            if (updates.containsKey("linkedClientId")) user.setLinkedClientId((String) updates.get("linkedClientId"));
            if (updates.containsKey("isActive")) user.setIsActive((Boolean) updates.get("isActive"));
            if (updates.containsKey("password") && updates.get("password") != null) {
                String raw = (String) updates.get("password");
                if (!raw.isBlank()) user.setPassword(passwordEncoder.encode(raw));
            }
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);
            return ResponseEntity.ok(Map.of("message", "Utilisateur mis à jour", "user", user));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/users/{id}/toggle-active")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> toggleUserActive(@PathVariable String id) {
        return userRepository.findById(id).map(user -> {
            user.setIsActive(!user.isActive());
            user.setUpdatedAt(Instant.now());
            userRepository.save(user);
            return ResponseEntity.ok(Map.of(
                    "message", user.isActive() ? "Utilisateur activé" : "Utilisateur désactivé",
                    "isActive", user.isActive()
            ));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getAllUsers() {
        List<User> users = userRepository.findAll();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/users/count")
    public ResponseEntity<?> getUserCount() {
        long count = userRepository.findAll()
                .stream()
                .filter(u -> "CUSTOMER".equals(u.getRole()))
                .count();
        return ResponseEntity.ok(Map.of("count", count));
    }

    @GetMapping("/users/registrations")
    public ResponseEntity<?> getUserRegistrations(@RequestParam(defaultValue = "7") int days) {
        if (days < 1) days = 7;
        if (days > 365) days = 365;

        List<User> customers = userRepository.findAll()
                .stream()
                .filter(u -> "CUSTOMER".equals(u.getRole()))
                .toList();

        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.format.DateTimeFormatter isoFormatter = java.time.format.DateTimeFormatter.ISO_LOCAL_DATE;
        java.time.format.DateTimeFormatter displayFormatter = java.time.format.DateTimeFormatter.ofPattern("MMM dd");

        List<Map<String, Object>> series = new java.util.ArrayList<>();

        for (int i = days - 1; i >= 0; i--) {
            java.time.LocalDate date = today.minusDays(i);
            java.time.Instant startOfDay = date.atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
            java.time.Instant endOfDay = date.plusDays(1).atStartOfDay(java.time.ZoneOffset.UTC).toInstant();

            long countUntilDate = customers.stream()
                    .filter(u -> {
                        Instant ca = u.getCreatedAt();
                        return ca == null || !ca.isAfter(endOfDay);
                    })
                    .count();

            long newOnDate = customers.stream()
                    .filter(u -> {
                        Instant ca = u.getCreatedAt();
                        return ca != null && !ca.isBefore(startOfDay) && ca.isBefore(endOfDay);
                    })
                    .count();

            Map<String, Object> point = new java.util.HashMap<>();
            point.put("date", date.format(isoFormatter));
            point.put("displayDate", date.format(displayFormatter));
            point.put("users", countUntilDate);
            point.put("newUsers", newOnDate);
            series.add(point);
        }

        long totalUsers = customers.size();
        long startCount = series.isEmpty() ? 0 : ((Number) series.get(0).get("users")).longValue();
        double percentageChange = 0.0;
        if (startCount == 0) {
            percentageChange = totalUsers > 0 ? 100.0 : 0.0;
        } else {
            percentageChange = ((double) (totalUsers - startCount) / startCount) * 100.0;
        }

        Map<String, Object> response = new java.util.HashMap<>();
        response.put("totalUsers", totalUsers);
        response.put("percentageChange", Math.round(percentageChange * 10.0) / 10.0);
        response.put("days", days);
        response.put("data", series);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getUserById(@PathVariable String id) {
        return userRepository.findById(id)
                .map(user -> ResponseEntity.ok((Object) user))
                .orElse(ResponseEntity.status(404).body(new CreateResponse("User not found", false)));
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteUser(@PathVariable String id) {
        if (!userRepository.existsById(id)) {
            return ResponseEntity.status(404).body(new CreateResponse("User not found", false));
        }
        userRepository.deleteById(id);
        return ResponseEntity.ok(new CreateResponse("User deleted successfully", true));
    }

    // ── Client count ──────────────────────────────────────────────────────
    @GetMapping("/clients/count")
    public ResponseEntity<?> getClientCount() {
        long count = clientRepository.count();
        return ResponseEntity.ok(Map.of("count", count));
    }

    // ── Client registrations over time (for growth chart) ─────────────────
    @GetMapping("/clients/registrations")
    public ResponseEntity<?> getClientRegistrations(@RequestParam(defaultValue = "7") int days) {
        if (days < 1) days = 7;
        if (days > 365) days = 365;

        List<Client> clients = clientRepository.findAll();

        java.time.LocalDate today = java.time.LocalDate.now();
        java.time.format.DateTimeFormatter isoFormatter = java.time.format.DateTimeFormatter.ISO_LOCAL_DATE;
        java.time.format.DateTimeFormatter displayFormatter = java.time.format.DateTimeFormatter.ofPattern("MMM dd");

        List<Map<String, Object>> series = new java.util.ArrayList<>();

        for (int i = days - 1; i >= 0; i--) {
            java.time.LocalDate date = today.minusDays(i);
            Instant startOfDay = date.atStartOfDay(java.time.ZoneOffset.UTC).toInstant();
            Instant endOfDay = date.plusDays(1).atStartOfDay(java.time.ZoneOffset.UTC).toInstant();

            long countUntilDate = clients.stream()
                    .filter(c -> {
                        Instant ca = c.getCreatedAt();
                        return ca == null || !ca.isAfter(endOfDay);
                    })
                    .count();

            long newOnDate = clients.stream()
                    .filter(c -> {
                        Instant ca = c.getCreatedAt();
                        return ca != null && !ca.isBefore(startOfDay) && ca.isBefore(endOfDay);
                    })
                    .count();

            Map<String, Object> point = new java.util.HashMap<>();
            point.put("date", date.format(isoFormatter));
            point.put("displayDate", date.format(displayFormatter));
            point.put("users", countUntilDate);   // keep "users" key for chart compatibility
            point.put("newUsers", newOnDate);
            series.add(point);
        }

        long totalClients = clients.size();
        long startCount = series.isEmpty() ? 0 : ((Number) series.get(0).get("users")).longValue();
        double percentageChange = 0.0;
        if (startCount == 0) {
            percentageChange = totalClients > 0 ? 100.0 : 0.0;
        } else {
            percentageChange = ((double) (totalClients - startCount) / startCount) * 100.0;
        }

        Map<String, Object> response = new java.util.HashMap<>();
        response.put("totalUsers", totalClients);  // keep "totalUsers" key for chart compatibility
        response.put("percentageChange", Math.round(percentageChange * 10.0) / 10.0);
        response.put("days", days);
        response.put("data", series);

        return ResponseEntity.ok(response);
    }
}