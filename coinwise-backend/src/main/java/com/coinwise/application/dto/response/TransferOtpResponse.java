package com.coinwise.application.dto.response;

public class TransferOtpResponse {

    private String maskedEmail;
    private long expiresInSeconds;
    private boolean emailDelivered;

    public TransferOtpResponse() {
    }

    public TransferOtpResponse(String maskedEmail, long expiresInSeconds, boolean emailDelivered) {
        this.maskedEmail = maskedEmail;
        this.expiresInSeconds = expiresInSeconds;
        this.emailDelivered = emailDelivered;
    }

    public String getMaskedEmail() {
        return maskedEmail;
    }

    public void setMaskedEmail(String maskedEmail) {
        this.maskedEmail = maskedEmail;
    }

    public long getExpiresInSeconds() {
        return expiresInSeconds;
    }

    public void setExpiresInSeconds(long expiresInSeconds) {
        this.expiresInSeconds = expiresInSeconds;
    }

    public boolean isEmailDelivered() {
        return emailDelivered;
    }

    public void setEmailDelivered(boolean emailDelivered) {
        this.emailDelivered = emailDelivered;
    }
}
