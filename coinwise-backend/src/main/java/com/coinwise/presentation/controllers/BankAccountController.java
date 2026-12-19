package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.request.CreateAccountRequest;
import com.coinwise.application.dto.response.AccountLookupResponse;
import com.coinwise.application.dto.response.AccountResponse;
import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.BalanceResponse;
import com.coinwise.application.services.BankAccountService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/accounts")
@Tag(name = "Bank Account Management", description = "Account creation, details, and balance inquiry endpoints")
public class BankAccountController {

    private final BankAccountService bankAccountService;

    public BankAccountController(BankAccountService bankAccountService) {
        this.bankAccountService = bankAccountService;
    }

    @PostMapping
    @PreAuthorize("hasRole('BANK_OFFICER')")
    @Operation(summary = "Create bank account for customer", description = "Bank Officer creates a single bank account for a registered customer.")
    public ResponseEntity<ApiResponse<AccountResponse>> createAccount(@Valid @RequestBody CreateAccountRequest request) {
        AccountResponse response = bankAccountService.createAccount(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Bank account created successfully", response));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Get current customer's bank account", description = "Authenticated customer views their own bank account details.")
    public ResponseEntity<ApiResponse<AccountResponse>> getMyAccount(Authentication authentication) {
        AccountResponse response = bankAccountService.getMyAccount(authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Account details retrieved successfully", response));
    }

    @GetMapping("/me/balance")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Get current customer's balance", description = "Authenticated customer views their own account balance.")
    public ResponseEntity<ApiResponse<BalanceResponse>> getMyBalance(Authentication authentication) {
        BalanceResponse response = bankAccountService.getMyBalance(authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("Account balance retrieved successfully", response));
    }

    @GetMapping("/lookup")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Lookup receiver account", description = "Returns masked recipient name and account status for transfer verification.")
    public ResponseEntity<ApiResponse<AccountLookupResponse>> lookupAccount(@RequestParam String accountNumber) {
        AccountLookupResponse response = bankAccountService.lookupAccount(accountNumber);
        return ResponseEntity.ok(ApiResponse.success("Account verified", response));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Get account details by ID", description = "Bank Officer or Super Admin retrieves bank account details.")
    public ResponseEntity<ApiResponse<AccountResponse>> getAccountById(@PathVariable Long id) {
        AccountResponse response = bankAccountService.getAccountById(id);
        return ResponseEntity.ok(ApiResponse.success("Account details retrieved successfully", response));
    }

    @GetMapping("/{id}/balance")
    @Operation(summary = "Get account balance", description = "Retrieve balance for an account. Enforces customer ownership unless requested by Bank Officer or Super Admin.")
    public ResponseEntity<ApiResponse<BalanceResponse>> getAccountBalance(
            @PathVariable Long id,
            Authentication authentication) {
        boolean isOfficerOrAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_BANK_OFFICER") || a.getAuthority().equals("ROLE_SUPER_ADMIN"));

        BalanceResponse response = bankAccountService.getAccountBalance(id, authentication.getName(), isOfficerOrAdmin);
        return ResponseEntity.ok(ApiResponse.success("Account balance retrieved successfully", response));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Update bank account status", description = "Freeze (INACTIVE), unfreeze (ACTIVE), or permanently close (CLOSED) a bank account.")
    public ResponseEntity<ApiResponse<AccountResponse>> updateAccountStatus(
            @PathVariable Long id,
            @RequestParam String status) {
        AccountResponse response = bankAccountService.updateAccountStatus(id, status);
        return ResponseEntity.ok(ApiResponse.success("Account status updated to " + response.getStatus(), response));
    }
}
