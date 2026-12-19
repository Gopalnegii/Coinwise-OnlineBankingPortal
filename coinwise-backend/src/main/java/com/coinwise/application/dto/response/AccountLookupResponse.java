package com.coinwise.application.dto.response;

public class AccountLookupResponse {

    private String accountNumber;
    private String maskedName;
    private String status;

    public AccountLookupResponse() {
    }

    public AccountLookupResponse(String accountNumber, String maskedName, String status) {
        this.accountNumber = accountNumber;
        this.maskedName = maskedName;
        this.status = status;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public void setAccountNumber(String accountNumber) {
        this.accountNumber = accountNumber;
    }

    public String getMaskedName() {
        return maskedName;
    }

    public void setMaskedName(String maskedName) {
        this.maskedName = maskedName;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
