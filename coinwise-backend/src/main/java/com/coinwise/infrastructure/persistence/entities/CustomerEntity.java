package com.coinwise.infrastructure.persistence.entities;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Objects;

@Entity
@Table(name = "CUSTOMER")
public class CustomerEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "customer_seq")
    @SequenceGenerator(name = "customer_seq", sequenceName = "CUSTOMER_SEQ", allocationSize = 1)
    @Column(name = "CUSTOMERID")
    private Long customerId;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "USERID", unique = true, nullable = false)
    private UserEntity user;

    @Column(name = "FULLNAME", nullable = false, length = 100)
    private String fullName;

    @Column(name = "PHONE", nullable = false, length = 15)
    private String phone;

    @Column(name = "ADDRESS", nullable = false, length = 500)
    private String address;

    @Column(name = "DATEOFBIRTH", nullable = false)
    private LocalDate dateOfBirth;

    @Column(name = "KYCIDTYPE", length = 20)
    private String kycIdType;

    @Column(name = "KYCIDMASKED", length = 30)
    private String kycIdMasked;

    @Column(name = "PANMASKED", length = 20)
    private String panMasked;

    @Column(name = "AADHAARMASKED", length = 20)
    private String aadhaarMasked;

    @Column(name = "KYCSTATUS", nullable = false, length = 20)
    private String kycStatus = "PENDING";

    @Column(name = "CREATEDAT", nullable = false)
    private LocalDateTime createdAt;

    public CustomerEntity() {
    }

    public CustomerEntity(Long customerId, UserEntity user, String fullName, String phone, String address, LocalDate dateOfBirth, LocalDateTime createdAt) {
        this.customerId = customerId;
        this.user = user;
        this.fullName = fullName;
        this.phone = phone;
        this.address = address;
        this.dateOfBirth = dateOfBirth;
        this.createdAt = createdAt;
    }

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.kycStatus == null || this.kycStatus.isBlank()) {
            this.kycStatus = "PENDING";
        }
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public UserEntity getUser() {
        return user;
    }

    public void setUser(UserEntity user) {
        this.user = user;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public String getKycIdType() {
        return kycIdType;
    }

    public void setKycIdType(String kycIdType) {
        this.kycIdType = kycIdType;
    }

    public String getKycIdMasked() {
        return kycIdMasked;
    }

    public void setKycIdMasked(String kycIdMasked) {
        this.kycIdMasked = kycIdMasked;
    }

    public String getPanMasked() {
        return panMasked;
    }

    public void setPanMasked(String panMasked) {
        this.panMasked = panMasked;
    }

    public String getAadhaarMasked() {
        return aadhaarMasked;
    }

    public void setAadhaarMasked(String aadhaarMasked) {
        this.aadhaarMasked = aadhaarMasked;
    }

    public String getKycStatus() {
        return kycStatus;
    }

    public void setKycStatus(String kycStatus) {
        this.kycStatus = kycStatus;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        CustomerEntity that = (CustomerEntity) o;
        return Objects.equals(customerId, that.customerId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(customerId);
    }
}
