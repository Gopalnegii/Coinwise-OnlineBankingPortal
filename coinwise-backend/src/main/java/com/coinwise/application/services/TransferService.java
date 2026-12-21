package com.coinwise.application.services;

import com.coinwise.application.dto.request.TransferRequest;
import com.coinwise.application.dto.response.TransactionResponse;
import com.coinwise.domain.exceptions.*;
import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.entities.TransactionEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class TransferService {

    private static final Logger log = LoggerFactory.getLogger(TransferService.class);
    private static final long IDEMPOTENCY_TTL_MILLIS = 10 * 60 * 1000L;

    private final JpaBankAccountRepository bankAccountRepository;
    private final JpaCustomerRepository customerRepository;
    private final JpaTransactionRepository transactionRepository;
    private final Map<String, CachedTransfer> idempotencyCache = new ConcurrentHashMap<>();

    private record CachedTransfer(TransactionResponse response, long createdAtMillis) {}

    public TransferService(
            JpaBankAccountRepository bankAccountRepository,
            JpaCustomerRepository customerRepository,
            JpaTransactionRepository transactionRepository) {
        this.bankAccountRepository = bankAccountRepository;
        this.customerRepository = customerRepository;
        this.transactionRepository = transactionRepository;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public TransactionResponse transferFunds(String senderUsername, TransferRequest request) {
        return transferFunds(senderUsername, request, null);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public TransactionResponse transferFunds(String senderUsername, TransferRequest request, String idempotencyKey) {
        String normalizedKey = (idempotencyKey != null && !idempotencyKey.isBlank())
                ? senderUsername + ":" + idempotencyKey.trim()
                : null;

        if (normalizedKey != null) {
            pruneExpiredKeys();
            CachedTransfer cached = idempotencyCache.get(normalizedKey);
            if (cached != null) {
                log.info("Returning cached idempotent transfer response for key '{}'", idempotencyKey);
                return cached.response();
            }
        }

        BigDecimal amount = request.getAmount();
        String receiverAccountNumber = request.getReceiverAccountNumber().trim();
        String description = request.getDescription() != null ? request.getDescription().trim() : null;

        log.info("Initiating fund transfer from user '{}' to account '{}' of amount {}",
                senderUsername, receiverAccountNumber, amount);

        // 1. Validate transfer amount > 0
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            log.warn("Transfer failed: Invalid amount {}", amount);
            throw new InvalidTransferException("Transfer amount must be strictly greater than zero");
        }

        // 2. Identify sender account from authenticated user
        CustomerEntity senderCustomer = customerRepository.findByUserUsername(senderUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + senderUsername));

        if (!"VERIFIED".equalsIgnoreCase(senderCustomer.getKycStatus())) {
            throw new InvalidTransferException("Outgoing transfers are blocked until your KYC is verified by a Bank Officer.");
        }

        BankAccountEntity initialSenderAccount = bankAccountRepository.findByCustomerCustomerId(senderCustomer.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException("No bank account found for customer: " + senderCustomer.getFullName()));

        // 3. Identify receiver account
        BankAccountEntity initialReceiverAccount = bankAccountRepository.findByAccountNumber(receiverAccountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Receiver account not found with account number: " + receiverAccountNumber));

        Long senderId = initialSenderAccount.getAccountId();
        Long receiverId = initialReceiverAccount.getAccountId();

        // 4. Validate sender and receiver are different
        if (senderId.equals(receiverId)) {
            log.warn("Transfer rejected: Sender account {} is same as receiver account {}", senderId, receiverId);
            throw new SameAccountException("Sender and receiver accounts must be different.");
        }

        // 5. Deadlock prevention: Lock accounts in deterministic ID order (lower ID first)
        Long firstId = Math.min(senderId, receiverId);
        Long secondId = Math.max(senderId, receiverId);

        BankAccountEntity firstLocked = bankAccountRepository.findByIdForUpdate(firstId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found with ID: " + firstId));

        BankAccountEntity secondLocked = bankAccountRepository.findByIdForUpdate(secondId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found with ID: " + secondId));

        BankAccountEntity lockedSender = senderId.equals(firstId) ? firstLocked : secondLocked;
        BankAccountEntity lockedReceiver = senderId.equals(firstId) ? secondLocked : firstLocked;

        // 6. Verify account statuses
        if (!"ACTIVE".equalsIgnoreCase(lockedSender.getStatus())) {
            log.warn("Transfer failed: Sender account {} status is {}", lockedSender.getAccountNumber(), lockedSender.getStatus());
            throw new InactiveAccountException("Sender account is " + lockedSender.getStatus() + ". Only active accounts can send funds.");
        }

        if (!"ACTIVE".equalsIgnoreCase(lockedReceiver.getStatus())) {
            log.warn("Transfer failed: Receiver account {} status is {}", lockedReceiver.getAccountNumber(), lockedReceiver.getStatus());
            throw new InactiveAccountException("Receiver account is " + lockedReceiver.getStatus() + ". Only active accounts can receive funds.");
        }

        // 7. Check sufficient balance
        if (lockedSender.getBalance().compareTo(amount) < 0) {
            log.warn("Transfer failed: Insufficient balance on account {}. Available: {}, Requested: {}",
                    lockedSender.getAccountNumber(), lockedSender.getBalance(), amount);
            throw new InsufficientBalanceException(String.format(
                    "Insufficient account balance. Available: %.2f, Transfer amount: %.2f",
                    lockedSender.getBalance(), amount));
        }

        // 8. Debit sender and credit receiver
        lockedSender.setBalance(lockedSender.getBalance().subtract(amount));
        lockedReceiver.setBalance(lockedReceiver.getBalance().add(amount));

        bankAccountRepository.save(lockedSender);
        bankAccountRepository.save(lockedReceiver);

        // 9. Record completed transaction
        TransactionEntity txn = new TransactionEntity();
        txn.setSenderAccount(lockedSender);
        txn.setReceiverAccount(lockedReceiver);
        txn.setAmount(amount);
        txn.setTransactionDate(LocalDateTime.now());
        txn.setDescription(description);

        TransactionEntity savedTxn = transactionRepository.save(txn);

        log.info("Transfer completed successfully. TransactionId: {}, Sender: {}, Receiver: {}, Amount: {}",
                savedTxn.getTransactionId(), lockedSender.getAccountNumber(), lockedReceiver.getAccountNumber(), amount);

        TransactionResponse response = new TransactionResponse(
                savedTxn.getTransactionId(),
                lockedSender.getAccountId(),
                lockedSender.getAccountNumber(),
                lockedSender.getCustomer().getFullName(),
                lockedReceiver.getAccountId(),
                lockedReceiver.getAccountNumber(),
                lockedReceiver.getCustomer().getFullName(),
                savedTxn.getAmount(),
                savedTxn.getTransactionDate(),
                savedTxn.getDescription(),
                "DEBIT" // From sender's perspective
        );

        if (normalizedKey != null) {
            idempotencyCache.put(normalizedKey, new CachedTransfer(response, System.currentTimeMillis()));
        }

        return response;
    }

    private void pruneExpiredKeys() {
        long cutoff = System.currentTimeMillis() - IDEMPOTENCY_TTL_MILLIS;
        idempotencyCache.entrySet().removeIf(entry -> entry.getValue().createdAtMillis() < cutoff);
    }
}
