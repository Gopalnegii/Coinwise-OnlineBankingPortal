package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.request.ForgotPasswordRequest;
import com.coinwise.application.dto.request.LoginRequest;
import com.coinwise.application.dto.request.ResetPasswordRequest;
import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.AuthResponse;
import com.coinwise.application.services.AuthService;
import com.coinwise.application.services.PasswordResetService;
import com.coinwise.infrastructure.security.LoginRateLimiter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Authentication, token generation, and password recovery endpoints")
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final LoginRateLimiter loginRateLimiter;

    public AuthController(
            AuthService authService,
            PasswordResetService passwordResetService,
            LoginRateLimiter loginRateLimiter) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.loginRateLimiter = loginRateLimiter;
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate user and receive JWT token", description = "Login using username or email and password. Generates JWT token upon successful authentication.")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest) {

        String clientKey = resolveClientKey(servletRequest);
        if (!loginRateLimiter.allowAttempt(clientKey)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(ApiResponse.error("Too many login attempts. Please wait a minute and try again."));
        }

        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success("Authentication successful", response));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request password reset link", description = "Sends a one-time password reset link to the registered email via Brevo if the account exists.")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request,
            HttpServletRequest servletRequest) {

        String clientKey = "reset:" + resolveClientKey(servletRequest);
        if (!loginRateLimiter.allowAttempt(clientKey)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(ApiResponse.error("Too many requests. Please wait a minute and try again."));
        }

        passwordResetService.requestPasswordReset(request.getEmail());
        return ResponseEntity.ok(ApiResponse.success(
                "If an active account exists with that email, a password reset link has been sent.", null));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password with token", description = "Validates the one-time reset token and sets a new BCrypt-hashed password.")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request.getToken(), request.getNewPassword());
        return ResponseEntity.ok(ApiResponse.success("Your password has been reset successfully. You can now sign in.", null));
    }

    private String resolveClientKey(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }
}
