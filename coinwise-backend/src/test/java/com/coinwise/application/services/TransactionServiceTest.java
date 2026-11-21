package com.coinwise.application.services;

import com.coinwise.application.dto.response.PageResponse;
import com.coinwise.application.dto.response.TransactionResponse;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.domain.exceptions.UnauthorizedOperationException;
import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.entities.TransactionEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaBankAccountRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaCustomerRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {

    @Mock
    private JpaTransactionRepository transactionRepository;

    @Mock
    private JpaCustomerRepository customerRepository;

    @Mock
    private JpaBankAccountRepository bankAccountRepository;

    @InjectMocks
    private TransactionService transactionService;

    private CustomerEntity customer1;
    private CustomerEntity customer2;
    private BankAccountEntity account1;
    private BankAccountEntity account2;
    private TransactionEntity txn1;

    @BeforeEach
    void setUp() {
        RoleEntity role = new RoleEntity(3L, "CUSTOMER");

        UserEntity user1 = new UserEntity(1L, "john.doe", "john@email.com", "pw", role, "ACTIVE", LocalDateTime.now());
        customer1 = new CustomerEntity(1L, user1, "John Doe", "9876543210", "123 Main St", LocalDate.of(1990, 5, 15), LocalDateTime.now());
        account1 = new BankAccountEntity(10L, customer1, "CW1000000001", new BigDecimal("44500.00"), "ACTIVE", LocalDateTime.now());

        UserEntity user2 = new UserEntity(2L, "jane.smith", "jane@email.com", "pw", role, "ACTIVE", LocalDateTime.now());
        customer2 = new CustomerEntity(2L, user2, "Jane Smith", "9876543211", "456 Park Ave", LocalDate.of(1992, 8, 22), LocalDateTime.now());
        account2 = new BankAccountEntity(20L, customer2, "CW1000000002", new BigDecimal("77000.00"), "ACTIVE", LocalDateTime.now());

        txn1 = new TransactionEntity(1L, account1, account2, new BigDecimal("5000.00"), LocalDateTime.now().minusDays(1), "Rent");
    }

    @Test
    @DisplayName("Customer views own transactions - correctly labeled as DEBIT or CREDIT")
    void testGetMyTransactions() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<TransactionEntity> page = new PageImpl<>(Collections.singletonList(txn1), pageable, 1);

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(customer1));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(account1));
        when(transactionRepository.findByAccountId(10L, pageable)).thenReturn(page);

        PageResponse<TransactionResponse> result = transactionService.getMyTransactions("john.doe", null, null, pageable);

        assertNotNull(result);
        assertEquals(1, result.getContent().size());
        TransactionResponse item = result.getContent().get(0);
        assertEquals("DEBIT", item.getTransactionType());
        assertEquals("CW1000000001", item.getSenderAccountNumber());
        assertEquals("CW1000000002", item.getReceiverAccountNumber());
    }

    @Test
    @DisplayName("Customer views specific transaction detail - success when involved")
    void testGetMyTransactionByIdSuccess() {
        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(customer1));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(account1));
        when(transactionRepository.findById(1L)).thenReturn(Optional.of(txn1));

        TransactionResponse result = transactionService.getMyTransactionById("john.doe", 1L);

        assertNotNull(result);
        assertEquals(1L, result.getTransactionId());
        assertEquals("DEBIT", result.getTransactionType());
    }

    @Test
    @DisplayName("Customer attempts to view another customer's transaction - throws UnauthorizedOperationException")
    void testGetMyTransactionByIdUnauthorized() {
        // Third party user
        UserEntity user3 = new UserEntity(3L, "stranger", "stranger@email.com", "pw", new RoleEntity(3L, "CUSTOMER"), "ACTIVE", LocalDateTime.now());
        CustomerEntity customer3 = new CustomerEntity(3L, user3, "Stranger", "111", "addr", LocalDate.of(1990, 1, 1), LocalDateTime.now());
        BankAccountEntity account3 = new BankAccountEntity(30L, customer3, "CW1000000003", new BigDecimal("1000.00"), "ACTIVE", LocalDateTime.now());

        when(customerRepository.findByUserUsername("stranger")).thenReturn(Optional.of(customer3));
        when(bankAccountRepository.findByCustomerCustomerId(3L)).thenReturn(Optional.of(account3));
        when(transactionRepository.findById(1L)).thenReturn(Optional.of(txn1));

        assertThrows(UnauthorizedOperationException.class,
                () -> transactionService.getMyTransactionById("stranger", 1L));
    }

    @Test
    @DisplayName("Bank Officer / Super Admin views all transactions")
    void testGetAllTransactionsAdmin() {
        Pageable pageable = PageRequest.of(0, 10);
        Page<TransactionEntity> page = new PageImpl<>(Collections.singletonList(txn1), pageable, 1);

        when(transactionRepository.findAllByOrderByTransactionDateDesc(pageable)).thenReturn(page);

        PageResponse<TransactionResponse> result = transactionService.getAllTransactions(null, null, pageable);

        assertNotNull(result);
        assertEquals(1, result.getContent().size());
        assertEquals(1L, result.getContent().get(0).getTransactionId());
    }

    @Test
    @DisplayName("Transaction not found - throws ResourceNotFoundException")
    void testTransactionNotFound() {
        when(transactionRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> transactionService.getTransactionById(999L));
    }
}
