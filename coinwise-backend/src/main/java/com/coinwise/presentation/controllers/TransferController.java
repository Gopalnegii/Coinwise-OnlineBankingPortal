package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.request.TransferRequest;
import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.TransactionResponse;
import com.coinwise.application.services.TransferService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/transfers")
@Tag(name = "Fund Transfers", description = "Internal account-to-account atomic fund transfer endpoints")
public class TransferController {

    private final TransferService transferService;

    public TransferController(TransferService transferService) {
        this.transferService = transferService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Transfer funds to another Coinwise account",
            description = "Performs an atomic internal transfer from the authenticated customer's account to the specified destination account.")
    public ResponseEntity<ApiResponse<TransactionResponse>> transferFunds(
            Authentication authentication,
            @Valid @RequestBody TransferRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        TransactionResponse response = transferService.transferFunds(authentication.getName(), request, idempotencyKey);
        return ResponseEntity.ok(ApiResponse.success("Fund transfer completed successfully", response));
    }
}
