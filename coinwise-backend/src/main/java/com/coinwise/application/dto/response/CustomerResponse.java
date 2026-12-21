package com.coinwise.application.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class CustomerResponse {

    private Long customerId;
    private Long userId;
    private String username;
    private String email;
    private String userStatus;
    private String fullName;
    private String phone;
    private String address;
    private LocalDate dateOfBirth;
    private Long accountId;
    private String accountNumber;
    private BigDecimal balance;
    private String accountStatus;
    private String kycIdType;
    private String kycIdMasked;
    private String panMasked;
    private String aadhaarMasked;
    private String kycStatus;
    private LocalDateTime createdAt;

    public CustomerResponse() {
    }

    public CustomerResponse(Long customerId, Long userId, String username, String email, String userStatus,
                            String fullName, String phone, String address, LocalDate dateOfBirth,
                            String accountNumber, BigDecimal balance, String accountStatus, LocalDateTime createdAt) {
        this.customerId = customerId;
        this.userId = userId;
        this.username = username;
        this.email = email;
        this.userStatus = userStatus;
        this.fullName = fullName;
        this.phone = phone;
        this.address = address;
        this.dateOfBirth = dateOfBirth;
        this.accountNumber = accountNumber;
        this.balance = balance;
        this.accountStatus = accountStatus;
        this.createdAt = createdAt;
    }

    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getUserStatus() { return userStatus; }
    public void setUserStatus(String userStatus) { this.userStatus = userStatus; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }

    public Long getAccountId() { return accountId; }
    public void setAccountId(Long accountId) { this.accountId = accountId; }

    public String getAccountNumber() { return accountNumber; }
    public void setAccountNumber(String accountNumber) { this.accountNumber = accountNumber; }

    public BigDecimal getBalance() { return balance; }
    public void setBalance(BigDecimal balance) { this.balance = balance; }

    public String getAccountStatus() { return accountStatus; }
    public void setAccountStatus(String accountStatus) { this.accountStatus = accountStatus; }

    public String getKycIdType() { return kycIdType; }
    public void setKycIdType(String kycIdType) { this.kycIdType = kycIdType; }

    public String getKycIdMasked() { return kycIdMasked; }
    public void setKycIdMasked(String kycIdMasked) { this.kycIdMasked = kycIdMasked; }

    public String getPanMasked() { return panMasked; }
    public void setPanMasked(String panMasked) { this.panMasked = panMasked; }

    public String getAadhaarMasked() { return aadhaarMasked; }
    public void setAadhaarMasked(String aadhaarMasked) { this.aadhaarMasked = aadhaarMasked; }

    public String getKycStatus() { return kycStatus; }
    public void setKycStatus(String kycStatus) { this.kycStatus = kycStatus; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
