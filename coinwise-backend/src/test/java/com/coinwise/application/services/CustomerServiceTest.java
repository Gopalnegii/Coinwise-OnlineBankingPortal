package com.coinwise.application.services;

import com.coinwise.application.dto.request.CreateCustomerRequest;
import com.coinwise.application.dto.request.UpdateCustomerRequest;
import com.coinwise.application.dto.response.CustomerResponse;
import com.coinwise.domain.exceptions.DuplicateResourceException;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaRoleRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CustomerServiceTest {

    @Mock
    private JpaCustomerRepository customerRepository;

    @Mock
    private JpaUserRepository userRepository;

    @Mock
    private JpaRoleRepository roleRepository;

    @Mock
    private JpaBankAccountRepository bankAccountRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private CustomerService customerService;

    private CreateCustomerRequest createRequest;
    private RoleEntity customerRole;

    @BeforeEach
    void setUp() {
        createRequest = new CreateCustomerRequest(
                "alice.wonder",
                "alice@email.com",
                "Password123",
                "Alice Wonder",
                "9876543210",
                "123 Wonderland Ave",
                LocalDate.of(1995, 4, 10)
        );
        customerRole = new RoleEntity(3L, "CUSTOMER");
    }

    @Test
    @DisplayName("Successful customer creation")
    void testSuccessfulCustomerCreation() {
        when(userRepository.existsByUsername("alice.wonder")).thenReturn(false);
        when(userRepository.existsByEmail("alice@email.com")).thenReturn(false);
        when(roleRepository.findByRoleName("CUSTOMER")).thenReturn(Optional.of(customerRole));
        when(passwordEncoder.encode("Password123")).thenReturn("encoded_pw");

        UserEntity savedUser = new UserEntity(10L, "alice.wonder", "alice@email.com", "encoded_pw", customerRole, "ACTIVE", LocalDateTime.now());
        when(userRepository.save(any(UserEntity.class))).thenReturn(savedUser);

        CustomerEntity savedCustomer = new CustomerEntity(5L, savedUser, "Alice Wonder", "9876543210", "123 Wonderland Ave", LocalDate.of(1995, 4, 10), LocalDateTime.now());
        when(customerRepository.save(any(CustomerEntity.class))).thenReturn(savedCustomer);
        when(bankAccountRepository.findByCustomerCustomerId(5L)).thenReturn(Optional.empty());

        CustomerResponse response = customerService.createCustomer(createRequest);

        assertNotNull(response);
        assertEquals("alice.wonder", response.getUsername());
        assertEquals("Alice Wonder", response.getFullName());
        assertEquals(5L, response.getCustomerId());
        verify(userRepository).save(any(UserEntity.class));
        verify(customerRepository).save(any(CustomerEntity.class));
    }

    @Test
    @DisplayName("Duplicate username - throws DuplicateResourceException")
    void testDuplicateUsername() {
        when(userRepository.existsByUsername("alice.wonder")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> customerService.createCustomer(createRequest));
        verify(userRepository, never()).save(any());
        verify(customerRepository, never()).save(any());
    }

    @Test
    @DisplayName("Duplicate email - throws DuplicateResourceException")
    void testDuplicateEmail() {
        when(userRepository.existsByUsername("alice.wonder")).thenReturn(false);
        when(userRepository.existsByEmail("alice@email.com")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> customerService.createCustomer(createRequest));
        verify(userRepository, never()).save(any());
        verify(customerRepository, never()).save(any());
    }

    @Test
    @DisplayName("Customer profile update")
    void testUpdateCustomer() {
        UserEntity user = new UserEntity(10L, "alice.wonder", "alice@email.com", "encoded_pw", customerRole, "ACTIVE", LocalDateTime.now());
        CustomerEntity existing = new CustomerEntity(5L, user, "Alice Wonder", "9876543210", "123 Old St", LocalDate.of(1995, 4, 10), LocalDateTime.now());

        UpdateCustomerRequest updateReq = new UpdateCustomerRequest("Alice W. New", "9876543299", "456 New St");

        when(customerRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(customerRepository.save(any(CustomerEntity.class))).thenAnswer(inv -> inv.getArgument(0));

        CustomerResponse response = customerService.updateCustomer(5L, updateReq);

        assertEquals("Alice W. New", response.getFullName());
        assertEquals("9876543299", response.getPhone());
        assertEquals("456 New St", response.getAddress());
    }

    @Test
    @DisplayName("Customer not found - throws ResourceNotFoundException")
    void testCustomerNotFound() {
        when(customerRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> customerService.getCustomerById(999L));
    }
}
