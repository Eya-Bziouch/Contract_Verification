package com.example.backend.controller;

import com.example.backend.dto.LoginRequest;
import com.example.backend.dto.LoginResponse;
import com.example.backend.model.Client;
import com.example.backend.model.User;
import com.example.backend.repository.ClientRepository;
import com.example.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        if (request.getLoginId() == null || request.getPassword() == null) {
            return ResponseEntity
                    .status(401)
                    .body(new LoginResponse("Identifiant ou mot de passe incorrect"));
        }

        String loginIdentifier = request.getLoginId().trim();

        // 1. Try finding in User collection (Admin or created User)
        User user = userRepository.findByLoginId(loginIdentifier);
        if (user == null && loginIdentifier.contains("@")) {
            user = userRepository.findByEmail(loginIdentifier);
        }

        if (user != null) {
            if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
                return ResponseEntity
                        .status(401)
                        .body(new LoginResponse("Identifiant ou mot de passe incorrect"));
            }

            if (!user.isActive()) {
                return ResponseEntity
                        .status(403)
                        .body(new LoginResponse("Votre compte est désactivé. Veuillez contacter le support."));
            }

            LoginResponse resp = new LoginResponse(
                    user.getLoginId(),
                    user.getRole(),
                    user.getName(),
                    user.getEmail(),
                    user.getLinkedClientId()
            );
            // Propagate mustResetPassword from the linked Client document if present
            if (user.getLinkedClientId() != null) {
                clientRepository.findById(user.getLinkedClientId()).ifPresent(c ->
                        resp.setMustResetPassword(Boolean.TRUE.equals(c.getMustResetPassword())));
            }
            return ResponseEntity.ok(resp);
        }

        // 2. Try finding directly in Client collection (Individual / Enterprise)
        Optional<Client> clientOpt = clientRepository.findById(loginIdentifier);
        if (clientOpt.isEmpty() && loginIdentifier.contains("@")) {
            clientOpt = clientRepository.findByEmail(loginIdentifier);
        }

        if (clientOpt.isPresent()) {
            Client client = clientOpt.get();

            if (client.getPassword() == null || !passwordEncoder.matches(request.getPassword(), client.getPassword())) {
                return ResponseEntity
                        .status(401)
                        .body(new LoginResponse("Identifiant ou mot de passe incorrect"));
            }

            String clientName;
            if ("entreprise".equals(client.getType())) {
                clientName = client.getCompanyName() != null && !client.getCompanyName().isBlank()
                        ? client.getCompanyName()
                        : client.getContactPerson();
            } else {
                String first = client.getFirstname() != null ? client.getFirstname() : "";
                String last = client.getLastname() != null ? client.getLastname() : "";
                clientName = (first + " " + last).trim();
            }
            if (clientName == null || clientName.isBlank()) {
                clientName = "Client";
            }

            LoginResponse resp = new LoginResponse(
                    client.getId(),
                    "CLIENT",
                    clientName,
                    client.getEmail(),
                    client.getId()
            );
            resp.setMustResetPassword(Boolean.TRUE.equals(client.getMustResetPassword()));
            return ResponseEntity.ok(resp);
        }

        return ResponseEntity
                .status(401)
                .body(new LoginResponse("Identifiant ou mot de passe incorrect"));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        return ResponseEntity.ok(Map.of("message", "Déconnexion réussie"));
    }

    @GetMapping("/test")
    public ResponseEntity<?> test() {
        return ResponseEntity.ok(new LoginResponse("Backend is running"));
    }

    @PostMapping("/contact-support")
    public ResponseEntity<?> contactSupport(@RequestBody Map<String, String> request) {
        String identifier = request.getOrDefault("identifier", "Anonymous");
        String subject = request.getOrDefault("subject", "Login Support Request");
        String message = request.getOrDefault("message", "");

        System.out.println("Support Request received from: " + identifier + " | Subject: " + subject);

        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Votre demande a été envoyée avec succès au Service Client.",
                "reference", "TK-" + (100000 + (int)(Math.random() * 900000))
        ));
    }
}