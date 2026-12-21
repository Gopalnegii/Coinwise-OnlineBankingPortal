package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.request.CreateCustomerRequest;
import com.coinwise.application.dto.request.UpdateCustomerRequest;
import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.CustomerResponse;
import com.coinwise.application.services.CustomerService;
import com.coinwise.application.services.OnboardingOtpService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
@Tag(name = "Customer Management", description = "Customer onboarding, profile management and search endpoints")
public class CustomerController {

    private final CustomerService customerService;
    private final OnboardingOtpService onboardingOtpService;

    public CustomerController(CustomerService customerService, OnboardingOtpService onboardingOtpService) {
        this.customerService = customerService;
        this.onboardingOtpService = onboardingOtpService;
    }

    @PostMapping("/email-otp/send")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Send onboarding email verification OTP", description = "Sends a 6-digit OTP to the prospective customer's email via Brevo.")
    public ResponseEntity<ApiResponse<Boolean>> sendOnboardingOtp(@RequestParam String email) {
        boolean delivered = onboardingOtpService.sendOnboardingOtp(email);
        String msg = delivered
                ? "Verification code sent to " + email.trim().toLowerCase()
                : "Unable to deliver verification code right now. Please try again.";
        return ResponseEntity.ok(ApiResponse.success(msg, delivered));
    }

    @PostMapping("/email-otp/verify")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Verify onboarding email OTP", description = "Verifies the 6-digit OTP before the officer can complete customer onboarding.")
    public ResponseEntity<ApiResponse<Void>> verifyOnboardingOtp(
            @RequestParam String email,
            @RequestParam String otp) {
        onboardingOtpService.verifyOnboardingOtp(email, otp);
        return ResponseEntity.ok(ApiResponse.success("Email address verified successfully.", null));
    }

    @PostMapping
    @PreAuthorize("hasRole('BANK_OFFICER')")
    @Operation(summary = "Create Customer profile and login credentials", description = "Bank Officer creates a customer login account and customer profile atomically after email OTP verification.")
    public ResponseEntity<ApiResponse<CustomerResponse>> createCustomer(@Valid @RequestBody CreateCustomerRequest request) {
        onboardingOtpService.consumeVerifiedOtp(request.getEmail());
        CustomerResponse response = customerService.createCustomer(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Customer created successfully", response));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Get or search all customers", description = "Bank Officer or Super Admin retrieves customers list with optional name/phone search query.")
    public ResponseEntity<ApiResponse<List<CustomerResponse>>> getAllCustomers(
            @RequestParam(required = false) String search) {
        List<CustomerResponse> response = customerService.getAllCustomers(search);
        return ResponseEntity.ok(ApiResponse.success("Customers retrieved successfully", response));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Get current customer's profile", description = "Authenticated customer views their own profile information.")
    public ResponseEntity<ApiResponse<CustomerResponse>> getMyProfile(Authentication authentication) {
        CustomerResponse response = customerService.getCustomerByUsername(authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Profile retrieved successfully", response));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Update current customer's profile", description = "Authenticated customer updates permitted personal info (name, phone, address).")
    public ResponseEntity<ApiResponse<CustomerResponse>> updateMyProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateCustomerRequest request) {
        CustomerResponse response = customerService.updateMyProfile(authentication.getName(), request);
        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", response));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Get customer details by ID", description = "Bank Officer or Super Admin retrieves specific customer details.")
    public ResponseEntity<ApiResponse<CustomerResponse>> getCustomerById(@PathVariable Long id) {
        CustomerResponse response = customerService.getCustomerById(id);
        return ResponseEntity.ok(ApiResponse.success("Customer details retrieved successfully", response));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Update customer details by ID", description = "Bank Officer or Super Admin updates customer personal information.")
    public ResponseEntity<ApiResponse<CustomerResponse>> updateCustomer(
            @PathVariable Long id,
            @Valid @RequestBody UpdateCustomerRequest request) {
        CustomerResponse response = customerService.updateCustomer(id, request);
        return ResponseEntity.ok(ApiResponse.success("Customer updated successfully", response));
    }

    @PostMapping("/{id}/resend-welcome")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Resend welcome set-password email", description = "Issues a fresh 24-hour Set-Password link via Brevo for a customer.")
    public ResponseEntity<ApiResponse<Boolean>> resendWelcome(@PathVariable Long id) {
        boolean delivered = customerService.resendWelcomeLink(id);
        String msg = delivered
                ? "Welcome set-password link sent to customer's email."
                : "Unable to send welcome email right now. Please try again later.";
        return ResponseEntity.ok(ApiResponse.success(msg, delivered));
    }

    @PatchMapping("/{id}/kyc-status")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Update customer KYC status", description = "Updates KYC verification status (PENDING, VERIFIED, REJECTED).")
    public ResponseEntity<ApiResponse<CustomerResponse>> updateKycStatus(
            @PathVariable Long id,
            @RequestParam String status) {
        CustomerResponse response = customerService.updateKycStatus(id, status);
        return ResponseEntity.ok(ApiResponse.success("KYC status updated to " + response.getKycStatus(), response));
    }
}
