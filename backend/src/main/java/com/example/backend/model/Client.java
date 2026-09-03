package com.example.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDate;

@Document(collection = "clients")
public class Client {

    @Id
    private String id; // CUST########

    // "grand_public" | "entreprise"
    private String type;

    // ── Common fields ───────────────────────────────────────────────────────
    @Indexed(unique = true, sparse = true)
    private String email;
    private String phone;
    private String address;
    private Instant createdAt;
    private Instant updatedAt;

    // ── Grand Public fields ─────────────────────────────────────────────────
    private String firstname;
    private String lastname;
    private LocalDate dateOfBirth;

    @Indexed(unique = true, sparse = true)
    private String cin;

    @Indexed(unique = true, sparse = true)
    private String passport;

    // "cin" | "passport"
    private String idType;
    private String info;

    // ── Entreprise fields ───────────────────────────────────────────────────
    @Indexed(unique = true, sparse = true)
    private String companyName;

    @Indexed(unique = true, sparse = true)
    private String taxNumber;

    private String website;
    private String contactPerson;
    private String phoneEnterprise;

    // ── Authentication & Security ──────────────────────────────────────────
    private String password;          // Hashed value (BCrypt)
    private Instant passwordUpdatedAt;
    private Boolean mustResetPassword;

    // ── Link to User (optional) ─────────────────────────────────────────────
    private String linkedUserId;

    // ── Constructors ────────────────────────────────────────────────────────
    public Client() {
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    // ── Getters & Setters ───────────────────────────────────────────────────
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }

    public String getFirstname() { return firstname; }
    public void setFirstname(String firstname) { this.firstname = firstname; }

    public String getLastname() { return lastname; }
    public void setLastname(String lastname) { this.lastname = lastname; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public String getCin() { return cin; }
    public void setCin(String cin) { this.cin = cin; }

    public String getPassport() { return passport; }
    public void setPassport(String passport) { this.passport = passport; }

    public String getIdType() { return idType; }
    public void setIdType(String idType) { this.idType = idType; }

    public String getInfo() { return info; }
    public void setInfo(String info) { this.info = info; }

    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }

    public String getTaxNumber() { return taxNumber; }
    public void setTaxNumber(String taxNumber) { this.taxNumber = taxNumber; }

    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }

    public String getContactPerson() { return contactPerson; }
    public void setContactPerson(String contactPerson) { this.contactPerson = contactPerson; }

    public String getPhoneEnterprise() { return phoneEnterprise; }
    public void setPhoneEnterprise(String phoneEnterprise) { this.phoneEnterprise = phoneEnterprise; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public Instant getPasswordUpdatedAt() { return passwordUpdatedAt; }
    public void setPasswordUpdatedAt(Instant passwordUpdatedAt) { this.passwordUpdatedAt = passwordUpdatedAt; }

    public Boolean getMustResetPassword() { return mustResetPassword; }
    public void setMustResetPassword(Boolean mustResetPassword) { this.mustResetPassword = mustResetPassword; }

    public String getLinkedUserId() { return linkedUserId; }
    public void setLinkedUserId(String linkedUserId) { this.linkedUserId = linkedUserId; }
}
