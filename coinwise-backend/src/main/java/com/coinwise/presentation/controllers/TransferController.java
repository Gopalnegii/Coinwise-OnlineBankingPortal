package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.request.TransferOtpRequest;
import com.coinwise.application.dto.request.TransferRequest;
import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.TransactionResponse;
import com.coinwise.application.dto.response.TransferOtpResponse;
import com.coinwise.application.services.TransferOtpService;
import com.coinwise.application.services.TransferService;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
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
@Tag(name = "Fund Transfers", description = "Internal account-to-account atomic fund transfer endpoints with OTP verification")
public class TransferController {

    private final TransferService transferService;
    private final TransferOtpService transferOtpService;
    private final JpaCustomerRepository customerRepository;

    public TransferController(
            TransferService transferService,
            TransferOtpService transferOtpService,
            JpaCustomerRepository customerRepository) {
        this.transferService = transferService;
        this.transferOtpService = transferOtpService;
        this.customerRepository = customerRepository;
    }

    @PostMapping("/otp")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Send OTP verification code for a fund transfer",
            description = "Validates transfer details and sends a 6-digit single-use verification code to the customer's registered email via Brevo.")
    public ResponseEntity<ApiResponse<TransferOtpResponse>> sendTransferOtp(
            Authentication authentication,
            @Valid @RequestBody TransferOtpRequest request) {
        TransferOtpResponse response = transferOtpService.sendTransferOtp(authentication.getName(), request);
        return ResponseEntity.ok(ApiResponse.success("Verification code sent to " + response.getMaskedEmail(), response));
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Transfer funds to another Coinwise account",
            description = "Verifies the 6-digit email OTP and performs an atomic internal transfer from the authenticated customer's account.")
    public ResponseEntity<ApiResponse<TransactionResponse>> transferFunds(
            Authentication authentication,
            @Valid @RequestBody TransferRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        CustomerEntity senderCustomer = customerRepository.findByUserUsername(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + authentication.getName()));

        transferOtpService.verifyAndConsumeOtp(
                senderCustomer.getUser(),
                request.getReceiverAccountNumber(),
                request.getAmount(),
                request.getOtp()
        );

        TransactionResponse response = transferService.transferFunds(authentication.getName(), request, idempotencyKey);
        return ResponseEntity.ok(ApiResponse.success("Fund transfer completed successfully", response));
    }
}
