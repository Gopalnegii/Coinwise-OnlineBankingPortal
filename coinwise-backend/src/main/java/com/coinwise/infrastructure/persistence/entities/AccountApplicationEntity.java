package com.coinwise.infrastructure.persistence.entities;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "ACCOUNT_APPLICATION")
public class AccountApplicationEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "account_application_seq")
    @SequenceGenerator(name = "account_application_seq", sequenceName = "ACCOUNT_APPLICATION_SEQ", allocationSize = 1)
    @Column(name = "APPLICATIONID")
    private Long applicationId;

    @Column(name = "USERNAME", nullable = false, length = 50)
    private String username;

    @Column(name = "EMAIL", nullable = false, length = 255)
    private String email;

    @Column(name = "FULLNAME", nullable = false, length = 100)
    private String fullName;

    @Column(name = "PHONE", nullable = false, length = 15)
    private String phone;

    @Column(name = "ADDRESS", nullable = false, length = 500)
    private String address;

    @Column(name = "DATEOFBIRTH", nullable = false)
    private LocalDate dateOfBirth;

    @Column(name = "KYCIDTYPE", nullable = false, length = 20)
    private String kycIdType;

    @Column(name = "KYCIDMASKED", nullable = false, length = 30)
    private String kycIdMasked;

    @Column(name = "INITIALDEPOSIT", nullable = false, precision = 15, scale = 2)
    private BigDecimal initialDeposit = BigDecimal.ZERO;

    @Column(name = "STATUS", nullable = false, length = 20)
    private String status = "PENDING_APPROVAL";

    @Column(name = "REJECTIONREASON", length = 255)
    private String rejectionReason;

    @Column(name = "REVIEWEDBY", length = 50)
    private String reviewedBy;

    @Column(name = "REVIEWEDAT")
    private LocalDateTime reviewedAt;

    @Column(name = "CREATEDAT", nullable = false)
    private LocalDateTime createdAt;

    public AccountApplicationEntity() {
    }

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null || this.status.isBlank()) {
            this.status = "PENDING_APPROVAL";
        }
        if (this.initialDeposit == null) {
            this.initialDeposit = BigDecimal.ZERO;
        }
    }

    public Long getApplicationId() { return applicationId; }
    public void setApplicationId(Long applicationId) { this.applicationId = applicationId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public String getKycIdType() { return kycIdType; }
    public void setKycIdType(String kycIdType) { this.kycIdType = kycIdType; }

    public String getKycIdMasked() { return kycIdMasked; }
    public void setKycIdMasked(String kycIdMasked) { this.kycIdMasked = kycIdMasked; }

    public BigDecimal getInitialDeposit() { return initialDeposit; }
    public void setInitialDeposit(BigDecimal initialDeposit) { this.initialDeposit = initialDeposit; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }

    public String getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(String reviewedBy) { this.reviewedBy = reviewedBy; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
