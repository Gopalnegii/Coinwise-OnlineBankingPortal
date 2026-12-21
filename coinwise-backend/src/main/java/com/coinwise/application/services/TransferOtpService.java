package com.coinwise.application.services;

import com.coinwise.application.dto.request.TransferOtpRequest;
import com.coinwise.application.dto.response.TransferOtpResponse;
import com.coinwise.domain.exceptions.InactiveAccountException;
import com.coinwise.domain.exceptions.InsufficientBalanceException;
import com.coinwise.domain.exceptions.InvalidTransferException;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.domain.exceptions.SameAccountException;
import com.coinwise.infrastructure.email.EmailService;
import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.entities.TransferOtpEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaTransferOtpRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class TransferOtpService {

    private static final Logger log = LoggerFactory.getLogger(TransferOtpService.class);
    private static final long OTP_EXPIRY_MINUTES = 5;
    private static final int MAX_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final JpaCustomerRepository customerRepository;
    private final JpaBankAccountRepository bankAccountRepository;
    private final JpaTransferOtpRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    public TransferOtpService(
            JpaCustomerRepository customerRepository,
            JpaBankAccountRepository bankAccountRepository,
            JpaTransferOtpRepository otpRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService) {
        this.customerRepository = customerRepository;
        this.bankAccountRepository = bankAccountRepository;
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    @Transactional
    public TransferOtpResponse sendTransferOtp(String senderUsername, TransferOtpRequest request) {
        String receiverAccountNumber = request.getReceiverAccountNumber().trim();
        BigDecimal amount = request.getAmount();

        CustomerEntity senderCustomer = customerRepository.findByUserUsername(senderUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + senderUsername));
        if (!"VERIFIED".equalsIgnoreCase(senderCustomer.getKycStatus())) {
            throw new InvalidTransferException("Outgoing transfers are blocked until your KYC is verified by a Bank Officer.");
        }
        UserEntity senderUser = senderCustomer.getUser();

        BankAccountEntity senderAccount = bankAccountRepository.findByCustomerCustomerId(senderCustomer.getCustomerId())
                .orElseThrow(() -> new ResourceNotFoundException("No bank account found for customer: " + senderCustomer.getFullName()));

        BankAccountEntity receiverAccount = bankAccountRepository.findByAccountNumber(receiverAccountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Receiver account not found with account number: " + receiverAccountNumber));

        if (senderAccount.getAccountId().equals(receiverAccount.getAccountId())) {
            throw new SameAccountException("Sender and receiver accounts must be different.");
        }
        if (!"ACTIVE".equalsIgnoreCase(senderAccount.getStatus())) {
            throw new InactiveAccountException("Sender account is " + senderAccount.getStatus() + ". Only active accounts can send funds.");
        }
        if (!"ACTIVE".equalsIgnoreCase(receiverAccount.getStatus())) {
            throw new InactiveAccountException("Receiver account is " + receiverAccount.getStatus() + ". Only active accounts can receive funds.");
        }
        if (senderAccount.getBalance().compareTo(amount) < 0) {
            throw new InsufficientBalanceException(String.format(
                    "Insufficient account balance. Available: %.2f, Transfer amount: %.2f",
                    senderAccount.getBalance(), amount));
        }

        // Invalidate prior unused OTPs for this user
        List<TransferOtpEntity> oldOtps = otpRepository.findByUserUserIdAndUsedFalse(senderUser.getUserId());
        for (TransferOtpEntity old : oldOtps) {
            old.setUsed(true);
        }
        if (!oldOtps.isEmpty()) {
            otpRepository.saveAll(oldOtps);
        }

        String otp = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));

        TransferOtpEntity entity = new TransferOtpEntity();
        entity.setUser(senderUser);
        entity.setReceiverAccountNumber(receiverAccountNumber);
        entity.setAmount(amount);
        entity.setOtpHash(passwordEncoder.encode(otp));
        entity.setExpiresAt(LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES));
        entity.setAttempts(0);
        entity.setUsed(false);
        otpRepository.save(entity);

        boolean delivered = emailService.sendTransferOtpEmail(
                senderUser.getEmail(),
                senderCustomer.getFullName(),
                otp,
                receiverAccountNumber,
                amount
        );

        log.info("Transfer OTP issued for user '{}' (delivered={})", senderUsername, delivered);
        return new TransferOtpResponse(
                maskEmail(senderUser.getEmail()),
                OTP_EXPIRY_MINUTES * 60,
                delivered
        );
    }

    @Transactional
    public void verifyAndConsumeOtp(UserEntity senderUser, String receiverAccountNumber, BigDecimal amount, String rawOtp) {
        if (rawOtp == null || rawOtp.isBlank()) {
            throw new InvalidTransferException("Please enter the 6-digit verification code sent to your email.");
        }

        TransferOtpEntity otpEntity = otpRepository
                .findTopByUserUserIdAndUsedFalseOrderByCreatedAtDesc(senderUser.getUserId())
                .orElseThrow(() -> new InvalidTransferException("No active verification code found. Please request a new OTP."));

        if (otpEntity.getExpiresAt().isBefore(LocalDateTime.now())) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new InvalidTransferException("Your verification code has expired. Please request a new OTP.");
        }

        if (!otpEntity.getReceiverAccountNumber().equalsIgnoreCase(receiverAccountNumber.trim())
                || otpEntity.getAmount().compareTo(amount) != 0) {
            throw new InvalidTransferException("Transfer details do not match the OTP request. Please request a new OTP.");
        }

        if (otpEntity.getAttempts() >= MAX_ATTEMPTS) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new InvalidTransferException("Too many incorrect OTP attempts. Please request a new OTP.");
        }

        if (!passwordEncoder.matches(rawOtp.trim(), otpEntity.getOtpHash())) {
            otpEntity.setAttempts(otpEntity.getAttempts() + 1);
            if (otpEntity.getAttempts() >= MAX_ATTEMPTS) {
                otpEntity.setUsed(true);
            }
            otpRepository.save(otpEntity);
            throw new InvalidTransferException("Invalid verification code. Please check your email and try again.");
        }

        otpEntity.setUsed(true);
        otpRepository.save(otpEntity);
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) {
            return "your registered email";
        }
        String[] parts = email.split("@", 2);
        String local = parts[0];
        String maskedLocal = local.length() <= 2
                ? local.charAt(0) + "*"
                : local.substring(0, 2) + "***";
        return maskedLocal + "@" + parts[1];
    }
}
