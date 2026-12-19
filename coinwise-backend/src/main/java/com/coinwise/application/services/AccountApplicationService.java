package com.coinwise.application.services;

import com.coinwise.application.dto.request.AccountApplicationRequest;
import com.coinwise.application.dto.request.CreateCustomerRequest;
import com.coinwise.application.dto.response.AccountApplicationResponse;
import com.coinwise.application.dto.response.CustomerResponse;
import com.coinwise.domain.exceptions.DuplicateResourceException;
import com.coinwise.domain.exceptions.InvalidTransferException;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.infrastructure.persistence.entities.AccountApplicationEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaAccountApplicationRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AccountApplicationService {

    private static final Logger log = LoggerFactory.getLogger(AccountApplicationService.class);

    private final JpaAccountApplicationRepository applicationRepository;
    private final JpaUserRepository userRepository;
    private final CustomerService customerService;

    public AccountApplicationService(
            JpaAccountApplicationRepository applicationRepository,
            JpaUserRepository userRepository,
            CustomerService customerService) {
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
        this.customerService = customerService;
    }

    @Transactional
    public AccountApplicationResponse submitApplication(AccountApplicationRequest request) {
        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        KycUtil.validateAdultAge(request.getDateOfBirth());
        String idType = KycUtil.normalizeIdType(request.getKycIdType());
        String maskedId = KycUtil.maskIdNumber(idType, request.getKycIdNumber());

        if (userRepository.existsByUsername(username)
                || applicationRepository.existsByUsernameIgnoreCaseAndStatus(username, "PENDING_APPROVAL")) {
            throw new DuplicateResourceException("Username '" + username + "' is already taken or pending approval.");
        }

        if (userRepository.existsByEmail(email)
                || applicationRepository.existsByEmailIgnoreCaseAndStatus(email, "PENDING_APPROVAL")) {
            throw new DuplicateResourceException("Email '" + email + "' is already registered or pending approval.");
        }

        AccountApplicationEntity entity = new AccountApplicationEntity();
        entity.setUsername(username);
        entity.setEmail(email);
        entity.setFullName(request.getFullName().trim());
        entity.setPhone(request.getPhone().trim());
        entity.setAddress(request.getAddress().trim());
        entity.setDateOfBirth(request.getDateOfBirth());
        entity.setKycIdType(idType);
        entity.setKycIdMasked(maskedId);
        entity.setInitialDeposit(request.getInitialDeposit() != null ? request.getInitialDeposit() : BigDecimal.ZERO);
        entity.setStatus("PENDING_APPROVAL");
        entity.setCreatedAt(LocalDateTime.now());

        AccountApplicationEntity saved = applicationRepository.save(entity);
        log.info("Submitted account application ID {} for username '{}'", saved.getApplicationId(), username);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AccountApplicationResponse> listApplications(String status) {
        List<AccountApplicationEntity> list = StringUtils.hasText(status)
                ? applicationRepository.findByStatusOrderByCreatedAtDesc(status.trim().toUpperCase())
                : applicationRepository.findAllByOrderByCreatedAtDesc();

        return list.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public CustomerResponse approveApplication(Long applicationId, String reviewerUsername) {
        AccountApplicationEntity app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found with ID: " + applicationId));

        if (!"PENDING_APPROVAL".equalsIgnoreCase(app.getStatus())) {
            throw new InvalidTransferException("Application has already been " + app.getStatus().toLowerCase() + ".");
        }

        CreateCustomerRequest createReq = new CreateCustomerRequest();
        createReq.setUsername(app.getUsername());
        createReq.setEmail(app.getEmail());
        createReq.setFullName(app.getFullName());
        createReq.setPhone(app.getPhone());
        createReq.setAddress(app.getAddress());
        createReq.setDateOfBirth(app.getDateOfBirth());
        createReq.setKycIdType(app.getKycIdType());
        // Pass masked value so CustomerService stores it as already verified without needing the raw ID again
        createReq.setKycIdNumber(app.getKycIdMasked());
        createReq.setOpenAccountImmediately(true);
        createReq.setInitialDeposit(app.getInitialDeposit() != null ? app.getInitialDeposit() : BigDecimal.ZERO);

        // No password supplied -> auto-generates BCrypt password & sends Brevo welcome Set-Password link
        CustomerResponse created = customerService.createCustomer(createReq);

        app.setStatus("APPROVED");
        app.setReviewedBy(reviewerUsername);
        app.setReviewedAt(LocalDateTime.now());
        applicationRepository.save(app);

        log.info("Approved application ID {} by '{}' -> CustomerId {}", applicationId, reviewerUsername, created.getCustomerId());
        return created;
    }

    @Transactional
    public AccountApplicationResponse rejectApplication(Long applicationId, String reviewerUsername, String reason) {
        AccountApplicationEntity app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found with ID: " + applicationId));

        if (!"PENDING_APPROVAL".equalsIgnoreCase(app.getStatus())) {
            throw new InvalidTransferException("Application has already been " + app.getStatus().toLowerCase() + ".");
        }

        app.setStatus("REJECTED");
        app.setRejectionReason(StringUtils.hasText(reason) ? reason.trim() : "Application declined by bank officer.");
        app.setReviewedBy(reviewerUsername);
        app.setReviewedAt(LocalDateTime.now());

        AccountApplicationEntity saved = applicationRepository.save(app);
        log.info("Rejected application ID {} by '{}'", applicationId, reviewerUsername);
        return mapToResponse(saved);
    }

    private AccountApplicationResponse mapToResponse(AccountApplicationEntity e) {
        AccountApplicationResponse r = new AccountApplicationResponse();
        r.setApplicationId(e.getApplicationId());
        r.setUsername(e.getUsername());
        r.setEmail(e.getEmail());
        r.setFullName(e.getFullName());
        r.setPhone(e.getPhone());
        r.setAddress(e.getAddress());
        r.setDateOfBirth(e.getDateOfBirth());
        r.setKycIdType(e.getKycIdType());
        r.setKycIdMasked(e.getKycIdMasked());
        r.setInitialDeposit(e.getInitialDeposit());
        r.setStatus(e.getStatus());
        r.setRejectionReason(e.getRejectionReason());
        r.setReviewedBy(e.getReviewedBy());
        r.setReviewedAt(e.getReviewedAt());
        r.setCreatedAt(e.getCreatedAt());
        return r;
    }
}
