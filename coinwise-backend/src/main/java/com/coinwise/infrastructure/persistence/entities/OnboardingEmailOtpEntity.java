package com.coinwise.infrastructure.persistence.entities;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "ONBOARDING_EMAIL_OTP")
public class OnboardingEmailOtpEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "onboarding_email_otp_seq")
    @SequenceGenerator(name = "onboarding_email_otp_seq", sequenceName = "ONBOARDING_EMAIL_OTP_SEQ", allocationSize = 1)
    @Column(name = "OTPID")
    private Long otpId;

    @Column(name = "EMAIL", nullable = false, length = 255)
    private String email;

    @Column(name = "OTPHASH", nullable = false, length = 255)
    private String otpHash;

    @Column(name = "EXPIRESAT", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "ATTEMPTS", nullable = false)
    private int attempts;

    @Column(name = "VERIFIED", nullable = false)
    private boolean verified;

    @Column(name = "USED", nullable = false)
    private boolean used;

    @Column(name = "CREATEDAT", nullable = false)
    private LocalDateTime createdAt;

    public OnboardingEmailOtpEntity() {
    }

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    public Long getOtpId() { return otpId; }
    public void setOtpId(Long otpId) { this.otpId = otpId; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getOtpHash() { return otpHash; }
    public void setOtpHash(String otpHash) { this.otpHash = otpHash; }

    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }

    public int getAttempts() { return attempts; }
    public void setAttempts(int attempts) { this.attempts = attempts; }

    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }

    public boolean isUsed() { return used; }
    public void setUsed(boolean used) { this.used = used; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
