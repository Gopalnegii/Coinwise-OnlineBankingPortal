package com.coinwise.application.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class TransactionResponse {

    private Long transactionId;
    private Long senderAccountId;
    private String senderAccountNumber;
    private String senderCustomerName;
    private Long receiverAccountId;
    private String receiverAccountNumber;
    private String receiverCustomerName;
    private BigDecimal amount;
    private LocalDateTime transactionDate;
    private String description;
    private String transactionType; // DEBIT, CREDIT, or null

    public TransactionResponse() {
    }

    public TransactionResponse(Long transactionId, Long senderAccountId, String senderAccountNumber, String senderCustomerName,
                               Long receiverAccountId, String receiverAccountNumber, String receiverCustomerName,
                               BigDecimal amount, LocalDateTime transactionDate, String description, String transactionType) {
        this.transactionId = transactionId;
        this.senderAccountId = senderAccountId;
        this.senderAccountNumber = senderAccountNumber;
        this.senderCustomerName = senderCustomerName;
        this.receiverAccountId = receiverAccountId;
        this.receiverAccountNumber = receiverAccountNumber;
        this.receiverCustomerName = receiverCustomerName;
        this.amount = amount;
        this.transactionDate = transactionDate;
        this.description = description;
        this.transactionType = transactionType;
    }

    public Long getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(Long transactionId) {
        this.transactionId = transactionId;
    }

    public Long getSenderAccountId() {
        return senderAccountId;
    }

    public void setSenderAccountId(Long senderAccountId) {
        this.senderAccountId = senderAccountId;
    }

    public String getSenderAccountNumber() {
        return senderAccountNumber;
    }

    public void setSenderAccountNumber(String senderAccountNumber) {
        this.senderAccountNumber = senderAccountNumber;
    }

    public String getSenderCustomerName() {
        return senderCustomerName;
    }

    public void setSenderCustomerName(String senderCustomerName) {
        this.senderCustomerName = senderCustomerName;
    }

    public Long getReceiverAccountId() {
        return receiverAccountId;
    }

    public void setReceiverAccountId(Long receiverAccountId) {
        this.receiverAccountId = receiverAccountId;
    }

    public String getReceiverAccountNumber() {
        return receiverAccountNumber;
    }

    public void setReceiverAccountNumber(String receiverAccountNumber) {
        this.receiverAccountNumber = receiverAccountNumber;
    }

    public String getReceiverCustomerName() {
        return receiverCustomerName;
    }

    public void setReceiverCustomerName(String receiverCustomerName) {
        this.receiverCustomerName = receiverCustomerName;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public LocalDateTime getTransactionDate() {
        return transactionDate;
    }

    public void setTransactionDate(LocalDateTime transactionDate) {
        this.transactionDate = transactionDate;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getTransactionType() {
        return transactionType;
    }

    public void setTransactionType(String transactionType) {
        this.transactionType = transactionType;
    }
}
