package com.example.backend.dto;

public class CreateResponse {
    private String message;
    private String loginId;
    private boolean success;

    public CreateResponse() {
    }

    public CreateResponse(String message, String loginId) {
        this.message = message;
        this.loginId = loginId;
        this.success = true;
    }

    public CreateResponse(String message, boolean success) {
        this.message = message;
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getLoginId() {
        return loginId;
    }

    public void setLoginId(String loginId) {
        this.loginId = loginId;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }
}