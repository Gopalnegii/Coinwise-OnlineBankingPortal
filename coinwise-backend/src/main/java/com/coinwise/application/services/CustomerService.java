package com.coinwise.application.services;

import com.coinwise.application.dto.request.CreateAccountRequest;
import com.coinwise.application.dto.request.CreateCustomerRequest;
import com.coinwise.application.dto.request.UpdateCustomerRequest;
import com.coinwise.application.dto.response.AccountResponse;
import com.coinwise.application.dto.response.CustomerResponse;
import com.coinwise.domain.enums.RoleType;
import com.coinwise.domain.exceptions.DuplicateResourceException;
import com.coinwise.domain.exceptions.InvalidTransferException;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaRoleRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private static final Logger log = LoggerFactory.getLogger(CustomerService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final JpaCustomerRepository customerRepository;
    private final JpaUserRepository userRepository;
    private final JpaRoleRepository roleRepository;
    private final JpaBankAccountRepository bankAccountRepository;
    private final BankAccountService bankAccountService;
    private final PasswordResetService passwordResetService;
    private final PasswordEncoder passwordEncoder;

    public CustomerService(
            JpaCustomerRepository customerRepository,
            JpaUserRepository userRepository,
            JpaRoleRepository roleRepository,
            JpaBankAccountRepository bankAccountRepository,
            BankAccountService bankAccountService,
            PasswordResetService passwordResetService,
            PasswordEncoder passwordEncoder) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.bankAccountRepository = bankAccountRepository;
        this.bankAccountService = bankAccountService;
        this.passwordResetService = passwordResetService;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public CustomerResponse createCustomer(CreateCustomerRequest request) {
        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        log.info("Creating new customer with username: {}, email: {}", username, email);

        KycUtil.validateAdultAge(request.getDateOfBirth());

        if (userRepository.existsByUsername(username)) {
            throw new DuplicateResourceException("Username '" + username + "' is already registered");
        }

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email '" + email + "' is already registered");
        }

        RoleEntity customerRole = roleRepository.findByRoleName(RoleType.CUSTOMER.name())
                .orElseThrow(() -> new ResourceNotFoundException("Role 'CUSTOMER' not configured in database"));

        boolean autoPassword = !StringUtils.hasText(request.getPassword());
        String rawPassword = autoPassword ? generateRandomPassword() : request.getPassword();

        // 1. Create and save UserEntity
        UserEntity user = new UserEntity();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(customerRole);
        user.setStatus("ACTIVE");
        user.setCreatedAt(LocalDateTime.now());
        UserEntity savedUser = userRepository.save(user);

        // 2. Create and save CustomerEntity with validated & masked PAN + Aadhaar (always starts PENDING)
        String panMasked = StringUtils.hasText(request.getPanNumber())
                ? KycUtil.validateAndMaskIdNumber("PAN", request.getPanNumber())
                : null;
        String aadhaarMasked = StringUtils.hasText(request.getAadhaarNumber())
                ? KycUtil.validateAndMaskIdNumber("AADHAAR", request.getAadhaarNumber())
                : null;

        // Backwards-compatibility if legacy kycIdType/kycIdNumber fields are sent
        String kycIdType = KycUtil.normalizeIdType(request.getKycIdType());
        String kycIdMasked = (kycIdType != null && StringUtils.hasText(request.getKycIdNumber()))
                ? KycUtil.validateAndMaskIdNumber(kycIdType, request.getKycIdNumber())
                : null;

        CustomerEntity customer = new CustomerEntity();
        customer.setUser(savedUser);
        customer.setFullName(request.getFullName().trim());
        customer.setPhone(request.getPhone().trim());
        customer.setAddress(request.getAddress().trim());
        customer.setDateOfBirth(request.getDateOfBirth());
        customer.setKycIdType(kycIdType);
        customer.setKycIdMasked(kycIdMasked);
        customer.setPanMasked(panMasked);
        customer.setAadhaarMasked(aadhaarMasked);
        // Never auto-mark VERIFIED from offline format checks alone; officer must explicitly verify documents
        customer.setKycStatus("PENDING");
        customer.setCreatedAt(LocalDateTime.now());
        CustomerEntity savedCustomer = customerRepository.save(customer);

        // 3. Optionally open bank account atomically in the same onboarding step
        String createdAccountNumber = null;
        if (Boolean.TRUE.equals(request.getOpenAccountImmediately())) {
            BigDecimal deposit = request.getInitialDeposit() != null ? request.getInitialDeposit() : BigDecimal.ZERO;
            AccountResponse account = bankAccountService.createAccount(
                    new CreateAccountRequest(savedCustomer.getCustomerId(), deposit)
            );
            createdAccountNumber = account.getAccountNumber();
        }

        // 4. Send Brevo welcome + Set-Password link when password was auto-generated
        if (autoPassword) {
            passwordResetService.sendWelcomeSetPasswordLink(savedUser, savedCustomer.getFullName(), createdAccountNumber);
        }

        log.info("Customer created successfully with CustomerId: {}", savedCustomer.getCustomerId());
        return mapToResponse(savedCustomer);
    }

    @Transactional
    public boolean resendWelcomeLink(Long customerId) {
        CustomerEntity customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + customerId));

        String accountNumber = bankAccountRepository.findByCustomerCustomerId(customerId)
                .map(BankAccountEntity::getAccountNumber)
                .orElse(null);

        return passwordResetService.sendWelcomeSetPasswordLink(customer.getUser(), customer.getFullName(), accountNumber);
    }

    @Transactional
    public CustomerResponse updateKycStatus(Long customerId, String newStatus) {
        CustomerEntity customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + customerId));

        String normalized = newStatus == null ? "" : newStatus.trim().toUpperCase();
        if (!normalized.equals("PENDING") && !normalized.equals("VERIFIED") && !normalized.equals("REJECTED")) {
            throw new InvalidTransferException("Invalid KYC status. Allowed values: PENDING, VERIFIED, REJECTED.");
        }

        customer.setKycStatus(normalized);
        CustomerEntity updated = customerRepository.save(customer);
        log.info("Customer ID {} KYC status updated to {}", customerId, normalized);
        return mapToResponse(updated);
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> getAllCustomers(String search) {
        List<CustomerEntity> customers;
        if (StringUtils.hasText(search)) {
            customers = customerRepository.searchCustomers(search.trim());
        } else {
            customers = customerRepository.findAll();
        }

        return customers.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerById(Long id) {
        CustomerEntity customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));
        return mapToResponse(customer);
    }

    @Transactional(readOnly = true)
    public CustomerResponse getCustomerByUsername(String username) {
        CustomerEntity customer = customerRepository.findByUserUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + username));
        return mapToResponse(customer);
    }

    @Transactional
    public CustomerResponse updateCustomer(Long id, UpdateCustomerRequest request) {
        CustomerEntity customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + id));

        customer.setFullName(request.getFullName().trim());
        customer.setPhone(request.getPhone().trim());
        customer.setAddress(request.getAddress().trim());

        CustomerEntity updated = customerRepository.save(customer);
        log.info("Customer ID {} profile updated", id);
        return mapToResponse(updated);
    }

    @Transactional
    public CustomerResponse updateMyProfile(String currentUsername, UpdateCustomerRequest request) {
        CustomerEntity customer = customerRepository.findByUserUsername(currentUsername)
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found for user: " + currentUsername));

        customer.setFullName(request.getFullName().trim());
        customer.setPhone(request.getPhone().trim());
        customer.setAddress(request.getAddress().trim());

        CustomerEntity updated = customerRepository.save(customer);
        log.info("Customer '{}' updated their own profile", currentUsername);
        return mapToResponse(updated);
    }

    private String generateRandomPassword() {
        byte[] bytes = new byte[24];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private CustomerResponse mapToResponse(CustomerEntity customer) {
        Optional<BankAccountEntity> accountOpt = bankAccountRepository.findByCustomerCustomerId(customer.getCustomerId());

        CustomerResponse resp = new CustomerResponse(
                customer.getCustomerId(),
                customer.getUser().getUserId(),
                customer.getUser().getUsername(),
                customer.getUser().getEmail(),
                customer.getUser().getStatus(),
                customer.getFullName(),
                customer.getPhone(),
                customer.getAddress(),
                customer.getDateOfBirth(),
                accountOpt.map(BankAccountEntity::getAccountNumber).orElse(null),
                accountOpt.map(BankAccountEntity::getBalance).orElse(null),
                accountOpt.map(BankAccountEntity::getStatus).orElse(null),
                customer.getCreatedAt()
        );
        resp.setAccountId(accountOpt.map(BankAccountEntity::getAccountId).orElse(null));
        resp.setKycIdType(customer.getKycIdType());
        resp.setKycIdMasked(customer.getKycIdMasked());
        resp.setPanMasked(customer.getPanMasked());
        resp.setAadhaarMasked(customer.getAadhaarMasked());
        resp.setKycStatus(customer.getKycStatus() != null ? customer.getKycStatus() : "PENDING");
        return resp;
    }
}
