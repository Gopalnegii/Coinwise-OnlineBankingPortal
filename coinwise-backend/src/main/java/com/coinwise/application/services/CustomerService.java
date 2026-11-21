package com.coinwise.application.services;

import com.coinwise.application.dto.request.CreateCustomerRequest;
import com.coinwise.application.dto.request.UpdateCustomerRequest;
import com.coinwise.application.dto.response.CustomerResponse;
import com.coinwise.domain.enums.RoleType;
import com.coinwise.domain.exceptions.DuplicateResourceException;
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

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private static final Logger log = LoggerFactory.getLogger(CustomerService.class);

    private final JpaCustomerRepository customerRepository;
    private final JpaUserRepository userRepository;
    private final JpaRoleRepository roleRepository;
    private final JpaBankAccountRepository bankAccountRepository;
    private final PasswordEncoder passwordEncoder;

    public CustomerService(
            JpaCustomerRepository customerRepository,
            JpaUserRepository userRepository,
            JpaRoleRepository roleRepository,
            JpaBankAccountRepository bankAccountRepository,
            PasswordEncoder passwordEncoder) {
        this.customerRepository = customerRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.bankAccountRepository = bankAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public CustomerResponse createCustomer(CreateCustomerRequest request) {
        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        log.info("Creating new customer with username: {}, email: {}", username, email);

        if (userRepository.existsByUsername(username)) {
            throw new DuplicateResourceException("Username '" + username + "' is already registered");
        }

        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email '" + email + "' is already registered");
        }

        RoleEntity customerRole = roleRepository.findByRoleName(RoleType.CUSTOMER.name())
                .orElseThrow(() -> new ResourceNotFoundException("Role 'CUSTOMER' not configured in database"));

        // 1. Create and save UserEntity
        UserEntity user = new UserEntity();
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(customerRole);
        user.setStatus("ACTIVE");
        user.setCreatedAt(LocalDateTime.now());

        UserEntity savedUser = userRepository.save(user);

        // 2. Create and save CustomerEntity
        CustomerEntity customer = new CustomerEntity();
        customer.setUser(savedUser);
        customer.setFullName(request.getFullName().trim());
        customer.setPhone(request.getPhone().trim());
        customer.setAddress(request.getAddress().trim());
        customer.setDateOfBirth(request.getDateOfBirth());
        customer.setCreatedAt(LocalDateTime.now());

        CustomerEntity savedCustomer = customerRepository.save(customer);
        log.info("Customer created successfully with CustomerId: {}", savedCustomer.getCustomerId());

        return mapToResponse(savedCustomer);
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

    private CustomerResponse mapToResponse(CustomerEntity customer) {
        Optional<BankAccountEntity> accountOpt = bankAccountRepository.findByCustomerCustomerId(customer.getCustomerId());

        String accountNumber = accountOpt.map(BankAccountEntity::getAccountNumber).orElse(null);
        java.math.BigDecimal balance = accountOpt.map(BankAccountEntity::getBalance).orElse(null);
        String accountStatus = accountOpt.map(BankAccountEntity::getStatus).orElse(null);

        return new CustomerResponse(
                customer.getCustomerId(),
                customer.getUser().getUserId(),
                customer.getUser().getUsername(),
                customer.getUser().getEmail(),
                customer.getUser().getStatus(),
                customer.getFullName(),
                customer.getPhone(),
                customer.getAddress(),
                customer.getDateOfBirth(),
                accountNumber,
                balance,
                accountStatus,
                customer.getCreatedAt()
        );
    }
}
