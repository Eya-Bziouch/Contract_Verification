package com.example.backend.dto;

public class LoginResponse {
    private String loginId;
    private String role;
    private String name;
    private String email;
    private String linkedClientId;
    private String message;
    private Boolean mustResetPassword;

    public LoginResponse() {
    }

    public LoginResponse(String loginId, String role, String name, String email, String linkedClientId) {
        this.loginId = loginId;
        this.role = role;
        this.name = name;
        this.email = email;
        this.linkedClientId = linkedClientId;
        this.message = "Login successful";
    }

    public LoginResponse(String loginId, String role, String name) {
        this(loginId, role, name, null, null);
    }

    /** Used for error responses — only the message field is relevant. */
    public LoginResponse(String message) {
        this.message = message;
    }

    public String getLoginId() {
        return loginId;
    }

    public void setLoginId(String loginId) {
        this.loginId = loginId;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getLinkedClientId() {
        return linkedClientId;
    }

    public void setLinkedClientId(String linkedClientId) {
        this.linkedClientId = linkedClientId;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Boolean getMustResetPassword() {
        return mustResetPassword;
    }

    public void setMustResetPassword(Boolean mustResetPassword) {
        this.mustResetPassword = mustResetPassword;
    }
}