package com.coinwise.application.services;

import com.coinwise.application.dto.request.CreateAccountRequest;
import com.coinwise.application.dto.response.AccountLookupResponse;
import com.coinwise.application.dto.response.AccountResponse;
import com.coinwise.application.dto.response.BalanceResponse;
import com.coinwise.domain.enums.RoleType;
import com.coinwise.domain.exceptions.DuplicateResourceException;
import com.coinwise.domain.exceptions.InvalidTransferException;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.domain.exceptions.UnauthorizedOperationException;
import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class BankAccountService {

    private static final Logger log = LoggerFactory.getLogger(BankAccountService.class);
    private static final SecureRandom random = new SecureRandom();

    private final JpaBankAccountRepository bankAccountRepository;
    private final JpaCustomerRepository customerRepository;

    public BankAccountService(
            JpaBankAccountRepository bankAccountRepository,
            JpaCustomerRepository customerRepository) {
        this.bankAccountRepository = bankAccountRepository;
        this.customerRepository = customerRepository;
    }

    @Transactional
    public AccountResponse createAccount(CreateAccountRequest request) {
        Long customerId = request.getCustomerId();
        log.info("Creating bank account for CustomerId: {}", customerId);

        CustomerEntity customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + customerId));

        // Enforce rule: Customer role only (no bank officer / super admin accounts)
        String userRole = customer.getUser().getRole().getRoleName();
        if (!RoleType.CUSTOMER.name().equalsIgnoreCase(userRole)) {
            throw new InvalidTransferException("Bank accounts can only be created for users with CUSTOMER role.");
        }

        // Enforce rule: One customer has exactly one bank account
        if (bankAccountRepository.existsByCustomerCustomerId(customerId)) {
            throw new DuplicateResourceException("Customer already has a bank account. Only one account per customer is permitted.");
        }

        BigDecimal initialDeposit = request.getInitialDeposit() != null ? request.getInitialDeposit() : BigDecimal.ZERO;
        if (initialDeposit.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidTransferException("Initial deposit cannot be negative");
        }

        String accountNumber = generateUniqueAccountNumber();

        BankAccountEntity account = new BankAccountEntity();
        account.setCustomer(customer);
        account.setAccountNumber(accountNumber);
        account.setBalance(initialDeposit);
        account.setStatus("ACTIVE");
        account.setCreatedAt(LocalDateTime.now());

        BankAccountEntity saved = bankAccountRepository.save(account);
        log.info("Bank account created successfully: AccountNumber: {}, ID: {}", saved.getAccountNumber(), saved.getAccountId());

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccountById(Long accountId) {
        BankAccountEntity account = bankAccountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Bank account not found with ID: " + accountId));
        return mapToResponse(account);
    }

    @Transactional(readOnly = true)
    public AccountResponse getMyAccount(String username) {
        CustomerEntity customer = customerRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + username));

        BankAccountEntity account = bankAccountRepository.findByCustomerCustomerId(customer.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException("No bank account found for customer: " + customer.getFullName()));

        return mapToResponse(account);
    }

    @Transactional(readOnly = true)
    public BalanceResponse getAccountBalance(Long accountId, String currentUsername, boolean isOfficerOrAdmin) {
        BankAccountEntity account = bankAccountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Bank account not found with ID: " + accountId));

        if (!isOfficerOrAdmin) {
            String ownerUsername = account.getCustomer().getUser().getUsername();
            if (!ownerUsername.equalsIgnoreCase(currentUsername)) {
                throw new UnauthorizedOperationException("Access denied: You can only view the balance of your own account.");
            }
        }

        return new BalanceResponse(account.getAccountNumber(), account.getBalance(), account.getStatus());
    }

    @Transactional(readOnly = true)
    public BalanceResponse getMyBalance(String username) {
        AccountResponse myAccount = getMyAccount(username);
        return new BalanceResponse(myAccount.getAccountNumber(), myAccount.getBalance(), myAccount.getStatus());
    }

    @Transactional
    public AccountResponse updateAccountStatus(Long accountId, String newStatus) {
        BankAccountEntity account = bankAccountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Bank account not found with ID: " + accountId));

        String normalized = newStatus == null ? "" : newStatus.trim().toUpperCase();
        if (!normalized.equals("ACTIVE") && !normalized.equals("INACTIVE") && !normalized.equals("CLOSED")) {
            throw new InvalidTransferException("Invalid account status. Allowed values: ACTIVE, INACTIVE, CLOSED.");
        }

        if ("CLOSED".equalsIgnoreCase(account.getStatus()) && !"CLOSED".equals(normalized)) {
            throw new InvalidTransferException("Closed accounts cannot be reopened.");
        }

        account.setStatus(normalized);
        BankAccountEntity updated = bankAccountRepository.save(account);
        log.info("Bank account {} status updated to {}", updated.getAccountNumber(), normalized);
        return mapToResponse(updated);
    }

    @Transactional(readOnly = true)
    public AccountLookupResponse lookupAccount(String accountNumber) {
        String normalized = accountNumber == null ? "" : accountNumber.trim();
        BankAccountEntity account = bankAccountRepository.findByAccountNumber(normalized)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found with account number: " + normalized));

        return new AccountLookupResponse(
                account.getAccountNumber(),
                maskCustomerName(account.getCustomer().getFullName()),
                account.getStatus()
        );
    }

    private String maskCustomerName(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return "Verified Account Holder";
        }
        String[] parts = fullName.trim().split("\\s+");
        StringBuilder masked = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            String part = parts[i];
            if (i > 0) {
                masked.append(' ');
            }
            if (part.length() <= 2) {
                masked.append(part.charAt(0)).append('*');
            } else {
                masked.append(part.substring(0, 2))
                      .append("*".repeat(Math.min(part.length() - 2, 4)));
            }
        }
        return masked.toString();
    }

    private String generateUniqueAccountNumber() {
        String accountNumber;
        do {
            long number = 1000000000L + (Math.abs(random.nextLong()) % 9000000000L);
            accountNumber = "CW" + number;
        } while (bankAccountRepository.existsByAccountNumber(accountNumber));

        return accountNumber;
    }

    private AccountResponse mapToResponse(BankAccountEntity account) {
        return new AccountResponse(
                account.getAccountId(),
                account.getCustomer().getCustomerId(),
                account.getCustomer().getFullName(),
                account.getAccountNumber(),
                account.getBalance(),
                account.getStatus(),
                account.getCreatedAt()
        );
    }
}
