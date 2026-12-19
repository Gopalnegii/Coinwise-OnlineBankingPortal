package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.request.AccountApplicationRequest;
import com.coinwise.application.dto.response.AccountApplicationResponse;
import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.CustomerResponse;
import com.coinwise.application.services.AccountApplicationService;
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
@RequestMapping("/api/applications")
@Tag(name = "Account Applications", description = "Self-service account opening requests and officer approval workflow")
public class AccountApplicationController {

    private final AccountApplicationService applicationService;

    public AccountApplicationController(AccountApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping
    @Operation(summary = "Submit self-service account opening application", description = "Public endpoint for prospective customers to apply for a Coinwise bank account.")
    public ResponseEntity<ApiResponse<AccountApplicationResponse>> submit(@Valid @RequestBody AccountApplicationRequest request) {
        AccountApplicationResponse response = applicationService.submitApplication(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Application submitted! A bank officer will review your request shortly.", response));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "List account applications", description = "Bank Officer or Super Admin lists self-service applications with optional status filter.")
    public ResponseEntity<ApiResponse<List<AccountApplicationResponse>>> list(
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(ApiResponse.success("Applications retrieved successfully", applicationService.listApplications(status)));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Approve application", description = "Creates customer, bank account, and emails a 24-hour Set-Password link via Brevo.")
    public ResponseEntity<ApiResponse<CustomerResponse>> approve(
            @PathVariable Long id,
            Authentication authentication) {
        CustomerResponse created = applicationService.approveApplication(id, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Application approved and welcome link sent to customer.", created));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Reject application", description = "Declines a pending account opening application with an optional reason.")
    public ResponseEntity<ApiResponse<AccountApplicationResponse>> reject(
            @PathVariable Long id,
            @RequestParam(required = false) String reason,
            Authentication authentication) {
        AccountApplicationResponse response = applicationService.rejectApplication(id, authentication.getName(), reason);
        return ResponseEntity.ok(ApiResponse.success("Application rejected.", response));
    }
}
