package com.coinwise.application.services;

import com.coinwise.domain.exceptions.DuplicateResourceException;
import com.coinwise.domain.exceptions.InvalidTransferException;
import com.coinwise.infrastructure.email.EmailService;
import com.coinwise.infrastructure.persistence.entities.OnboardingEmailOtpEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaOnboardingEmailOtpRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class OnboardingOtpService {

    private static final Logger log = LoggerFactory.getLogger(OnboardingOtpService.class);
    private static final long OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final JpaOnboardingEmailOtpRepository otpRepository;
    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    public OnboardingOtpService(
            JpaOnboardingEmailOtpRepository otpRepository,
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    @Transactional
    public boolean sendOnboardingOtp(String rawEmail) {
        String email = normalizeEmail(rawEmail);
        if (email.isBlank() || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new InvalidTransferException("Please enter a valid email address.");
        }

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email '" + email + "' is already registered.");
        }

        // Invalidate previous unused OTPs for this email
        List<OnboardingEmailOtpEntity> oldOtps = otpRepository.findByEmailIgnoreCaseAndUsedFalse(email);
        for (OnboardingEmailOtpEntity old : oldOtps) {
            old.setUsed(true);
        }
        if (!oldOtps.isEmpty()) {
            otpRepository.saveAll(oldOtps);
        }

        String otp = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));

        OnboardingEmailOtpEntity entity = new OnboardingEmailOtpEntity();
        entity.setEmail(email);
        entity.setOtpHash(passwordEncoder.encode(otp));
        entity.setExpiresAt(LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES));
        entity.setAttempts(0);
        entity.setVerified(false);
        entity.setUsed(false);
        otpRepository.save(entity);

        boolean delivered = emailService.sendOnboardingOtpEmail(email, otp);
        log.info("Onboarding email OTP sent to '{}' (delivered={})", email, delivered);
        return delivered;
    }

    @Transactional
    public void verifyOnboardingOtp(String rawEmail, String rawOtp) {
        String email = normalizeEmail(rawEmail);
        if (rawOtp == null || !rawOtp.trim().matches("^\\d{6}$")) {
            throw new InvalidTransferException("Please enter a valid 6-digit verification code.");
        }

        OnboardingEmailOtpEntity entity = otpRepository
                .findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new InvalidTransferException("No active verification code found for this email. Please send a code first."));

        if (entity.getExpiresAt().isBefore(LocalDateTime.now())) {
            entity.setUsed(true);
            otpRepository.save(entity);
            throw new InvalidTransferException("Verification code expired. Please request a new code.");
        }

        if (entity.getAttempts() >= MAX_ATTEMPTS) {
            entity.setUsed(true);
            otpRepository.save(entity);
            throw new InvalidTransferException("Too many incorrect attempts. Please request a new code.");
        }

        if (!passwordEncoder.matches(rawOtp.trim(), entity.getOtpHash())) {
            entity.setAttempts(entity.getAttempts() + 1);
            if (entity.getAttempts() >= MAX_ATTEMPTS) {
                entity.setUsed(true);
            }
            otpRepository.save(entity);
            throw new InvalidTransferException("Invalid verification code. Please check the email and try again.");
        }

        entity.setVerified(true);
        otpRepository.save(entity);
        log.info("Onboarding email '{}' verified successfully", email);
    }

    @Transactional
    public void consumeVerifiedOtp(String rawEmail) {
        String email = normalizeEmail(rawEmail);
        OnboardingEmailOtpEntity entity = otpRepository
                .findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new InvalidTransferException("Customer email must be verified with OTP before onboarding."));

        if (!entity.isVerified()) {
            throw new InvalidTransferException("Customer email is not verified yet. Please verify the 6-digit OTP first.");
        }

        if (entity.getExpiresAt().isBefore(LocalDateTime.now())) {
            entity.setUsed(true);
            otpRepository.save(entity);
            throw new InvalidTransferException("Email verification expired. Please verify the customer's email again.");
        }

        entity.setUsed(true);
        otpRepository.save(entity);
    }

    private String normalizeEmail(String rawEmail) {
        return rawEmail == null ? "" : rawEmail.trim().toLowerCase();
    }
}
