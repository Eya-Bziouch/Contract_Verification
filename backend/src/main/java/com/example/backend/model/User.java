package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "users")
public class User {

    @Id
    private String id;

    @Indexed(unique = true)
    private String loginId;        // "AD12345678" or "CUST12345678"

    private String password;       // Hashed password
    private String role;           // "ADMIN" or "CUSTOMER"

    @Indexed(unique = true)
    private String email;

    private String name;
    private boolean isActive;
    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();

    // If role = CUSTOMER, optionally linked to a Client entity ID ("CUST########")
    private String linkedClientId;

    // Constructors
    public User() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public User(String loginId, String password, String role, String email, String name) {
        this.loginId = loginId;
        this.password = password;
        this.role = role;
        this.email = email;
        this.name = name;
        this.isActive = true;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    // Getters and Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getLoginId() {
        return loginId;
    }

    public void setLoginId(String loginId) {
        this.loginId = loginId;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public boolean isActive() {
        return isActive;
    }

    public void setIsActive(boolean isActive) {
        this.isActive = isActive;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public String getLinkedClientId() {
        return linkedClientId;
    }

    public void setLinkedClientId(String linkedClientId) {
        this.linkedClientId = linkedClientId;
    }
}