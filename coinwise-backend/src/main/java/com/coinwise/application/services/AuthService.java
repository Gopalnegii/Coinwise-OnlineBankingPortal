package com.coinwise.application.services;

import com.coinwise.application.dto.request.LoginRequest;
import com.coinwise.application.dto.response.AuthResponse;
import com.coinwise.domain.exceptions.UnauthorizedOperationException;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import com.coinwise.infrastructure.security.JwtUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String identifier = request.getUsername().trim();
        log.info("Login attempt for user/email: {}", identifier);

        UserEntity user = userRepository.findByUsernameOrEmail(identifier, identifier)
                .orElseThrow(() -> {
                    log.warn("Login failed: User not found for identifier '{}'", identifier);
                    return new BadCredentialsException("Invalid username or password");
                });

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            log.warn("Login failed: Bad credentials for user '{}'", user.getUsername());
            throw new BadCredentialsException("Invalid username or password");
        }

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            log.warn("Login rejected: User '{}' status is {}", user.getUsername(), user.getStatus());
            throw new UnauthorizedOperationException("User account is " + user.getStatus() + ". Please contact bank support.");
        }

        String role = user.getRole().getRoleName();
        String token = jwtUtil.generateToken(user.getUserId(), user.getUsername(), user.getEmail(), role);

        log.info("Login successful for user '{}' with role '{}'", user.getUsername(), role);

        return new AuthResponse(
                token,
                jwtUtil.getExpirationMs(),
                user.getUserId(),
                user.getUsername(),
                user.getEmail(),
                role
        );
    }
}
