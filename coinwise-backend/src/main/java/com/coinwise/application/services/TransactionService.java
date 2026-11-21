package com.coinwise.application.services;

import com.coinwise.application.dto.response.PageResponse;
import com.coinwise.application.dto.response.TransactionResponse;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.domain.exceptions.UnauthorizedOperationException;
import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.entities.TransactionEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaTransactionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class TransactionService {

    private final JpaTransactionRepository transactionRepository;
    private final JpaCustomerRepository customerRepository;
    private final JpaBankAccountRepository bankAccountRepository;

    public TransactionService(
            JpaTransactionRepository transactionRepository,
            JpaCustomerRepository customerRepository,
            JpaBankAccountRepository bankAccountRepository) {
        this.transactionRepository = transactionRepository;
        this.customerRepository = customerRepository;
        this.bankAccountRepository = bankAccountRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<TransactionResponse> getMyTransactions(
            String username,
            LocalDateTime startDate,
            LocalDateTime endDate,
            Pageable pageable) {

        CustomerEntity customer = customerRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + username));

        BankAccountEntity account = bankAccountRepository.findByCustomerCustomerId(customer.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException("No bank account found for customer: " + customer.getFullName()));

        Long accountId = account.getAccountId();
        Page<TransactionEntity> page;

        if (startDate != null && endDate != null) {
            page = transactionRepository.findByAccountIdAndDateRange(accountId, startDate, endDate, pageable);
        } else {
            page = transactionRepository.findByAccountId(accountId, pageable);
        }

        List<TransactionResponse> mapped = page.getContent().stream()
                .map(txn -> mapToResponse(txn, accountId))
                .collect(Collectors.toList());

        return PageResponse.of(page, mapped);
    }

    @Transactional(readOnly = true)
    public TransactionResponse getMyTransactionById(String username, Long transactionId) {
        CustomerEntity customer = customerRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + username));

        BankAccountEntity account = bankAccountRepository.findByCustomerCustomerId(customer.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException("No bank account found for customer: " + customer.getFullName()));

        TransactionEntity txn = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found with ID: " + transactionId));

        Long myAccountId = account.getAccountId();
        boolean isSender = txn.getSenderAccount().getAccountId().equals(myAccountId);
        boolean isReceiver = txn.getReceiverAccount().getAccountId().equals(myAccountId);

        if (!isSender && !isReceiver) {
            throw new UnauthorizedOperationException("Access denied: You can only view transactions involving your own account.");
        }

        return mapToResponse(txn, myAccountId);
    }

    @Transactional(readOnly = true)
    public PageResponse<TransactionResponse> getAllTransactions(
            LocalDateTime startDate,
            LocalDateTime endDate,
            Pageable pageable) {

        Page<TransactionEntity> page;
        if (startDate != null && endDate != null) {
            page = transactionRepository.findByDateRange(startDate, endDate, pageable);
        } else {
            page = transactionRepository.findAllByOrderByTransactionDateDesc(pageable);
        }

        List<TransactionResponse> mapped = page.getContent().stream()
                .map(txn -> mapToResponse(txn, null))
                .collect(Collectors.toList());

        return PageResponse.of(page, mapped);
    }

    @Transactional(readOnly = true)
    public TransactionResponse getTransactionById(Long transactionId) {
        TransactionEntity txn = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found with ID: " + transactionId));

        return mapToResponse(txn, null);
    }

    private TransactionResponse mapToResponse(TransactionEntity txn, Long viewingAccountId) {
        String type = null;
        if (viewingAccountId != null) {
            if (txn.getSenderAccount().getAccountId().equals(viewingAccountId)) {
                type = "DEBIT";
            } else if (txn.getReceiverAccount().getAccountId().equals(viewingAccountId)) {
                type = "CREDIT";
            }
        }

        return new TransactionResponse(
                txn.getTransactionId(),
                txn.getSenderAccount().getAccountId(),
                txn.getSenderAccount().getAccountNumber(),
                txn.getSenderAccount().getCustomer().getFullName(),
                txn.getReceiverAccount().getAccountId(),
                txn.getReceiverAccount().getAccountNumber(),
                txn.getReceiverAccount().getCustomer().getFullName(),
                txn.getAmount(),
                txn.getTransactionDate(),
                txn.getDescription(),
                type
        );
    }
}
