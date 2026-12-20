package com.coinwise.application.services;

import com.coinwise.domain.exceptions.InvalidTransferException;
import com.coinwise.infrastructure.email.EmailService;
import com.coinwise.infrastructure.persistence.entities.PasswordResetTokenEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaPasswordResetTokenRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final long TOKEN_EXPIRY_MINUTES = 30;
    private static final long WELCOME_TOKEN_EXPIRY_HOURS = 24;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final JpaUserRepository userRepository;
    private final JpaPasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Value("${FRONTEND_URL:https://coinwise-online-banking-portal.vercel.app}")
    private String frontendUrl;

    public PasswordResetService(
            JpaUserRepository userRepository,
            JpaPasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    @Transactional
    public void requestPasswordReset(String rawEmail) {
        String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase();
        Optional<UserEntity> optionalUser = userRepository.findByEmailIgnoreCase(email);

        if (optionalUser.isEmpty()) {
            log.info("Password reset requested for unregistered email (silent ignore)");
            return;
        }

        UserEntity user = optionalUser.get();
        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            log.info("Password reset skipped for non-active user '{}'", user.getUsername());
            return;
        }

        // Invalidate any previous unused reset tokens for this user
        List<PasswordResetTokenEntity> activeTokens = tokenRepository.findByUserUserIdAndUsedFalse(user.getUserId());
        for (PasswordResetTokenEntity old : activeTokens) {
            old.setUsed(true);
        }
        if (!activeTokens.isEmpty()) {
            tokenRepository.saveAll(activeTokens);
        }

        // Generate URL-safe raw token and store only its SHA-256 hash
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        String tokenHash = sha256Hex(rawToken);

        PasswordResetTokenEntity entity = new PasswordResetTokenEntity();
        entity.setUser(user);
        entity.setTokenHash(tokenHash);
        entity.setExpiresAt(LocalDateTime.now().plusMinutes(TOKEN_EXPIRY_MINUTES));
        entity.setUsed(false);
        tokenRepository.save(entity);

        String baseUrl = frontendUrl.trim().replaceAll("/+$", "");
        String resetLink = baseUrl + "/reset-password?token=" + rawToken;
        emailService.sendPasswordResetEmail(user.getEmail(), user.getUsername(), resetLink);
    }

    @Transactional
    public boolean sendWelcomeSetPasswordLink(UserEntity user, String fullName, String accountNumber) {
        List<PasswordResetTokenEntity> activeTokens = tokenRepository.findByUserUserIdAndUsedFalse(user.getUserId());
        for (PasswordResetTokenEntity old : activeTokens) {
            old.setUsed(true);
        }
        if (!activeTokens.isEmpty()) {
            tokenRepository.saveAll(activeTokens);
        }

        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        String tokenHash = sha256Hex(rawToken);

        PasswordResetTokenEntity entity = new PasswordResetTokenEntity();
        entity.setUser(user);
        entity.setTokenHash(tokenHash);
        entity.setExpiresAt(LocalDateTime.now().plusHours(WELCOME_TOKEN_EXPIRY_HOURS));
        entity.setUsed(false);
        tokenRepository.save(entity);

        String baseUrl = frontendUrl.trim().replaceAll("/+$", "");
        String setPasswordLink = baseUrl + "/reset-password?token=" + rawToken;
        return emailService.sendWelcomeEmail(user.getEmail(), fullName, user.getUsername(), accountNumber, setPasswordLink);
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        String tokenHash = sha256Hex(rawToken == null ? "" : rawToken.trim());
        PasswordResetTokenEntity tokenEntity = tokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new InvalidTransferException("Invalid or expired password reset link."));

        if (tokenEntity.isUsed()) {
            throw new InvalidTransferException("This password reset link has already been used.");
        }

        if (tokenEntity.getExpiresAt().isBefore(LocalDateTime.now())) {
            tokenEntity.setUsed(true);
            tokenRepository.save(tokenEntity);
            throw new InvalidTransferException("This password reset link has expired. Please request a new one.");
        }

        UserEntity user = tokenEntity.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        tokenEntity.setUsed(true);
        tokenRepository.save(tokenEntity);

        log.info("Password reset completed for user '{}'", user.getUsername());
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to hash reset token", ex);
        }
    }
}
