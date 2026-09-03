package com.example.backend.dto;

import com.example.backend.model.Client;

import java.time.Instant;
import java.time.LocalDate;

public class ClientDTO {

    private String id;
    private String type;
    private String email;
    private String phone;
    private String address;
    private Instant createdAt;
    private Instant updatedAt;

    // Grand Public
    private String firstname;
    private String lastname;
    private LocalDate dateOfBirth;
    private String cin;
    private String passport;
    private String idType;
    private String info;

    // Entreprise
    private String companyName;
    private String taxNumber;
    private String website;
    private String contactPerson;
    private String phoneEnterprise;
    private String linkedUserId;
    private Instant passwordUpdatedAt;
    private Boolean mustResetPassword;

    public ClientDTO() {
    }

    public ClientDTO(Client client) {
        if (client != null) {
            this.id = client.getId();
            this.type = client.getType();
            this.email = client.getEmail();
            this.phone = client.getPhone();
            this.address = client.getAddress();
            this.createdAt = client.getCreatedAt();
            this.updatedAt = client.getUpdatedAt();
            this.firstname = client.getFirstname();
            this.lastname = client.getLastname();
            this.dateOfBirth = client.getDateOfBirth();
            this.cin = client.getCin();
            this.passport = client.getPassport();
            this.idType = client.getIdType();
            this.info = client.getInfo();
            this.companyName = client.getCompanyName();
            this.taxNumber = client.getTaxNumber();
            this.website = client.getWebsite();
            this.contactPerson = client.getContactPerson();
            this.phoneEnterprise = client.getPhoneEnterprise();
            this.linkedUserId = client.getLinkedUserId();
            this.passwordUpdatedAt = client.getPasswordUpdatedAt();
            this.mustResetPassword = client.getMustResetPassword();
        }
    }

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

    public String getLinkedUserId() { return linkedUserId; }
    public void setLinkedUserId(String linkedUserId) { this.linkedUserId = linkedUserId; }

    public Instant getPasswordUpdatedAt() { return passwordUpdatedAt; }
    public void setPasswordUpdatedAt(Instant passwordUpdatedAt) { this.passwordUpdatedAt = passwordUpdatedAt; }

    public Boolean getMustResetPassword() { return mustResetPassword; }
    public void setMustResetPassword(Boolean mustResetPassword) { this.mustResetPassword = mustResetPassword; }
}
