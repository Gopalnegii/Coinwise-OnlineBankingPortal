package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.PageResponse;
import com.coinwise.application.dto.response.TransactionResponse;
import com.coinwise.application.services.TransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/transactions")
@Tag(name = "Transaction History", description = "Transaction retrieval and history audit endpoints")
public class TransactionController {

    private final TransactionService transactionService;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Get current customer's transaction history",
            description = "Authenticated customer views their own incoming and outgoing transactions with optional date range and pagination.")
    public ResponseEntity<ApiResponse<PageResponse<TransactionResponse>>> getMyTransactions(
            Authentication authentication,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Pageable pageable = PageRequest.of(page, size);
        PageResponse<TransactionResponse> response = transactionService.getMyTransactions(
                authentication.getName(), startDate, endDate, pageable);

        return ResponseEntity.ok(ApiResponse.success("Transaction history retrieved successfully", response));
    }

    @GetMapping("/me/{id}")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Get current customer's specific transaction details",
            description = "Authenticated customer views details of a specific transaction involving their account.")
    public ResponseEntity<ApiResponse<TransactionResponse>> getMyTransactionById(
            Authentication authentication,
            @PathVariable Long id) {

        TransactionResponse response = transactionService.getMyTransactionById(authentication.getName(), id);
        return ResponseEntity.ok(ApiResponse.success("Transaction details retrieved successfully", response));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Get all transactions (Admin / Bank Officer view)",
            description = "Authorized administrative users view all completed transactions across customers with optional date range and pagination.")
    public ResponseEntity<ApiResponse<PageResponse<TransactionResponse>>> getAllTransactions(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Pageable pageable = PageRequest.of(page, size);
        PageResponse<TransactionResponse> response = transactionService.getAllTransactions(startDate, endDate, pageable);

        return ResponseEntity.ok(ApiResponse.success("All transactions retrieved successfully", response));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('BANK_OFFICER', 'SUPER_ADMIN')")
    @Operation(summary = "Get transaction details by ID (Admin / Bank Officer view)",
            description = "Authorized administrative users view specific transaction details.")
    public ResponseEntity<ApiResponse<TransactionResponse>> getTransactionById(@PathVariable Long id) {
        TransactionResponse response = transactionService.getTransactionById(id);
        return ResponseEntity.ok(ApiResponse.success("Transaction details retrieved successfully", response));
    }
}
