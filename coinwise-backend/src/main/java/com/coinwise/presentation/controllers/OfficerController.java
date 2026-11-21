package com.coinwise.presentation.controllers;

import com.coinwise.application.dto.request.CreateOfficerRequest;
import com.coinwise.application.dto.response.ApiResponse;
import com.coinwise.application.dto.response.UserResponse;
import com.coinwise.application.services.OfficerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/officers")
@Tag(name = "Bank Officer Management", description = "Endpoints for Super Admin to create and manage Bank Officers")
public class OfficerController {

    private final OfficerService officerService;

    public OfficerController(OfficerService officerService) {
        this.officerService = officerService;
    }

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create Bank Officer", description = "Super Admin creates a new Bank Officer credential.")
    public ResponseEntity<ApiResponse<UserResponse>> createOfficer(@Valid @RequestBody CreateOfficerRequest request) {
        UserResponse response = officerService.createOfficer(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Bank Officer created successfully", response));
    }

    @GetMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "List or search Bank Officers", description = "Super Admin retrieves list of Bank Officers with optional search query.")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllOfficers(@RequestParam(required = false) String search) {
        List<UserResponse> officers = officerService.getAllOfficers(search);
        return ResponseEntity.ok(ApiResponse.success("Bank Officers retrieved successfully", officers));
    }
}
