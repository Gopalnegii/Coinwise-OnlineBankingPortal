package com.coinwise.application.services;

import com.coinwise.application.dto.request.CreateAccountRequest;
import com.coinwise.application.dto.response.AccountResponse;
import com.coinwise.application.dto.response.BalanceResponse;
import com.coinwise.domain.exceptions.DuplicateResourceException;
import com.coinwise.domain.exceptions.InvalidTransferException;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.domain.exceptions.UnauthorizedOperationException;
import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BankAccountServiceTest {

    @Mock
    private JpaBankAccountRepository bankAccountRepository;

    @Mock
    private JpaCustomerRepository customerRepository;

    @InjectMocks
    private BankAccountService bankAccountService;

    private CustomerEntity customer;
    private UserEntity user;
    private RoleEntity customerRole;

    @BeforeEach
    void setUp() {
        customerRole = new RoleEntity(3L, "CUSTOMER");
        user = new UserEntity(1L, "john.doe", "john.doe@email.com", "pw", customerRole, "ACTIVE", LocalDateTime.now());
        customer = new CustomerEntity(1L, user, "John Doe", "9876543210", "123 Main St", LocalDate.of(1990, 5, 15), LocalDateTime.now());
    }

    @Test
    @DisplayName("Successful account creation")
    void testSuccessfulAccountCreation() {
        CreateAccountRequest request = new CreateAccountRequest(1L, new BigDecimal("5000.00"));

        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(bankAccountRepository.existsByCustomerCustomerId(1L)).thenReturn(false);
        when(bankAccountRepository.existsByAccountNumber(anyString())).thenReturn(false);

        BankAccountEntity savedAccount = new BankAccountEntity(10L, customer, "CW1234567890", new BigDecimal("5000.00"), "ACTIVE", LocalDateTime.now());
        when(bankAccountRepository.save(any(BankAccountEntity.class))).thenReturn(savedAccount);

        AccountResponse response = bankAccountService.createAccount(request);

        assertNotNull(response);
        assertEquals("CW1234567890", response.getAccountNumber());
        assertEquals(new BigDecimal("5000.00"), response.getBalance());
        assertEquals("ACTIVE", response.getStatus());
        assertEquals("John Doe", response.getCustomerName());
        verify(bankAccountRepository).save(any(BankAccountEntity.class));
    }

    @Test
    @DisplayName("Duplicate account creation for same customer - throws DuplicateResourceException")
    void testDuplicateAccountCreation() {
        CreateAccountRequest request = new CreateAccountRequest(1L, BigDecimal.ZERO);

        when(customerRepository.findById(1L)).thenReturn(Optional.of(customer));
        when(bankAccountRepository.existsByCustomerCustomerId(1L)).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> bankAccountService.createAccount(request));
        verify(bankAccountRepository, never()).save(any());
    }

    @Test
    @DisplayName("Account creation for non-existent customer - throws ResourceNotFoundException")
    void testInvalidCustomer() {
        CreateAccountRequest request = new CreateAccountRequest(999L, BigDecimal.ZERO);

        when(customerRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> bankAccountService.createAccount(request));
    }

    @Test
    @DisplayName("Account creation for BANK_OFFICER role - throws InvalidTransferException")
    void testAccountCreationForOfficerRejected() {
        RoleEntity officerRole = new RoleEntity(2L, "BANK_OFFICER");
        UserEntity officerUser = new UserEntity(2L, "officer", "off@bank.com", "pw", officerRole, "ACTIVE", LocalDateTime.now());
        CustomerEntity officerAsCustomer = new CustomerEntity(2L, officerUser, "Officer Name", "123", "addr", LocalDate.of(1990, 1, 1), LocalDateTime.now());

        CreateAccountRequest request = new CreateAccountRequest(2L, BigDecimal.ZERO);

        when(customerRepository.findById(2L)).thenReturn(Optional.of(officerAsCustomer));

        assertThrows(InvalidTransferException.class, () -> bankAccountService.createAccount(request));
    }

    @Test
    @DisplayName("Customer checks own balance - success")
    void testCustomerChecksOwnBalance() {
        BankAccountEntity account = new BankAccountEntity(10L, customer, "CW1234567890", new BigDecimal("15000.00"), "ACTIVE", LocalDateTime.now());
        when(bankAccountRepository.findById(10L)).thenReturn(Optional.of(account));

        BalanceResponse response = bankAccountService.getAccountBalance(10L, "john.doe", false);

        assertNotNull(response);
        assertEquals("CW1234567890", response.getAccountNumber());
        assertEquals(new BigDecimal("15000.00"), response.getBalance());
    }

    @Test
    @DisplayName("Customer checks another customer's balance - throws UnauthorizedOperationException")
    void testCustomerChecksAnotherBalanceUnauthorized() {
        BankAccountEntity account = new BankAccountEntity(10L, customer, "CW1234567890", new BigDecimal("15000.00"), "ACTIVE", LocalDateTime.now());
        when(bankAccountRepository.findById(10L)).thenReturn(Optional.of(account));

        assertThrows(UnauthorizedOperationException.class,
                () -> bankAccountService.getAccountBalance(10L, "hacker.user", false));
    }

    @Test
    @DisplayName("Bank Officer checks any customer's balance - success")
    void testOfficerChecksCustomerBalance() {
        BankAccountEntity account = new BankAccountEntity(10L, customer, "CW1234567890", new BigDecimal("15000.00"), "ACTIVE", LocalDateTime.now());
        when(bankAccountRepository.findById(10L)).thenReturn(Optional.of(account));

        BalanceResponse response = bankAccountService.getAccountBalance(10L, "officer1", true);

        assertNotNull(response);
        assertEquals(new BigDecimal("15000.00"), response.getBalance());
    }
}
