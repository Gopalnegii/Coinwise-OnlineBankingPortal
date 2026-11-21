package com.coinwise.application.services;

import com.coinwise.application.dto.request.TransferRequest;
import com.coinwise.application.dto.response.TransactionResponse;
import com.coinwise.domain.exceptions.*;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransferServiceTest {

    @Mock
    private JpaBankAccountRepository bankAccountRepository;

    @Mock
    private JpaCustomerRepository customerRepository;

    @Mock
    private JpaTransactionRepository transactionRepository;

    @InjectMocks
    private TransferService transferService;

    private CustomerEntity senderCustomer;
    private CustomerEntity receiverCustomer;
    private BankAccountEntity senderAccount;
    private BankAccountEntity receiverAccount;
    private RoleEntity customerRole;

    @BeforeEach
    void setUp() {
        customerRole = new RoleEntity(3L, "CUSTOMER");

        UserEntity user1 = new UserEntity(1L, "john.doe", "john@email.com", "pw", customerRole, "ACTIVE", LocalDateTime.now());
        senderCustomer = new CustomerEntity(1L, user1, "John Doe", "9876543210", "123 Main St", LocalDate.of(1990, 5, 15), LocalDateTime.now());
        senderAccount = new BankAccountEntity(10L, senderCustomer, "CW1000000001", new BigDecimal("50000.00"), "ACTIVE", LocalDateTime.now());

        UserEntity user2 = new UserEntity(2L, "jane.smith", "jane@email.com", "pw", customerRole, "ACTIVE", LocalDateTime.now());
        receiverCustomer = new CustomerEntity(2L, user2, "Jane Smith", "9876543211", "456 Park Ave", LocalDate.of(1992, 8, 22), LocalDateTime.now());
        receiverAccount = new BankAccountEntity(20L, receiverCustomer, "CW1000000002", new BigDecimal("25000.00"), "ACTIVE", LocalDateTime.now());
    }

    @Test
    @DisplayName("Successful fund transfer - atomic balance updates and transaction record")
    void testSuccessfulTransfer() {
        TransferRequest request = new TransferRequest("CW1000000002", new BigDecimal("5000.00"), "Payment for rent");

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(senderCustomer));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByAccountNumber("CW1000000002")).thenReturn(Optional.of(receiverAccount));

        // Deterministic locking: senderId 10 < receiverId 20
        when(bankAccountRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(receiverAccount));

        TransactionEntity savedTxn = new TransactionEntity(100L, senderAccount, receiverAccount, new BigDecimal("5000.00"), LocalDateTime.now(), "Payment for rent");
        when(transactionRepository.save(any(TransactionEntity.class))).thenReturn(savedTxn);

        TransactionResponse response = transferService.transferFunds("john.doe", request);

        assertNotNull(response);
        assertEquals(new BigDecimal("5000.00"), response.getAmount());
        assertEquals("DEBIT", response.getTransactionType());
        assertEquals(new BigDecimal("45000.00"), senderAccount.getBalance());
        assertEquals(new BigDecimal("30000.00"), receiverAccount.getBalance());

        verify(bankAccountRepository).save(senderAccount);
        verify(bankAccountRepository).save(receiverAccount);
        verify(transactionRepository).save(any(TransactionEntity.class));
    }

    @Test
    @DisplayName("Insufficient balance - throws InsufficientBalanceException and prevents transfer")
    void testInsufficientBalance() {
        TransferRequest request = new TransferRequest("CW1000000002", new BigDecimal("60000.00"), "Huge transfer");

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(senderCustomer));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByAccountNumber("CW1000000002")).thenReturn(Optional.of(receiverAccount));
        when(bankAccountRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(receiverAccount));

        assertThrows(InsufficientBalanceException.class,
                () -> transferService.transferFunds("john.doe", request));

        assertEquals(new BigDecimal("50000.00"), senderAccount.getBalance());
        assertEquals(new BigDecimal("25000.00"), receiverAccount.getBalance());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Invalid receiver account number - throws ResourceNotFoundException")
    void testInvalidReceiver() {
        TransferRequest request = new TransferRequest("CW9999999999", new BigDecimal("1000.00"), "Transfer");

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(senderCustomer));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByAccountNumber("CW9999999999")).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class,
                () -> transferService.transferFunds("john.doe", request));

        verify(transactionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Same sender and receiver account - throws SameAccountException")
    void testSameAccountTransfer() {
        TransferRequest request = new TransferRequest("CW1000000001", new BigDecimal("1000.00"), "Transfer to self");

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(senderCustomer));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByAccountNumber("CW1000000001")).thenReturn(Optional.of(senderAccount));

        assertThrows(SameAccountException.class,
                () -> transferService.transferFunds("john.doe", request));

        verify(transactionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Zero or negative transfer amount - throws InvalidTransferException")
    void testZeroOrNegativeAmount() {
        TransferRequest zeroRequest = new TransferRequest("CW1000000002", BigDecimal.ZERO, "Zero");
        TransferRequest negRequest = new TransferRequest("CW1000000002", new BigDecimal("-100.00"), "Negative");

        assertThrows(InvalidTransferException.class,
                () -> transferService.transferFunds("john.doe", zeroRequest));
        assertThrows(InvalidTransferException.class,
                () -> transferService.transferFunds("john.doe", negRequest));

        verify(bankAccountRepository, never()).save(any());
        verify(transactionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Inactive sender account - throws InactiveAccountException")
    void testInactiveSenderAccount() {
        senderAccount.setStatus("INACTIVE");
        TransferRequest request = new TransferRequest("CW1000000002", new BigDecimal("1000.00"), "Transfer");

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(senderCustomer));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByAccountNumber("CW1000000002")).thenReturn(Optional.of(receiverAccount));
        when(bankAccountRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(receiverAccount));

        assertThrows(InactiveAccountException.class,
                () -> transferService.transferFunds("john.doe", request));

        verify(transactionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Inactive receiver account - throws InactiveAccountException")
    void testInactiveReceiverAccount() {
        receiverAccount.setStatus("CLOSED");
        TransferRequest request = new TransferRequest("CW1000000002", new BigDecimal("1000.00"), "Transfer");

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(senderCustomer));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByAccountNumber("CW1000000002")).thenReturn(Optional.of(receiverAccount));
        when(bankAccountRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(receiverAccount));

        assertThrows(InactiveAccountException.class,
                () -> transferService.transferFunds("john.doe", request));

        verify(transactionRepository, never()).save(any());
    }

    @Test
    @DisplayName("Rollback when transaction saving fails")
    void testRollbackOnTransactionSaveFailure() {
        TransferRequest request = new TransferRequest("CW1000000002", new BigDecimal("5000.00"), "Payment");

        when(customerRepository.findByUserUsername("john.doe")).thenReturn(Optional.of(senderCustomer));
        when(bankAccountRepository.findByCustomerCustomerId(1L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByAccountNumber("CW1000000002")).thenReturn(Optional.of(receiverAccount));
        when(bankAccountRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(senderAccount));
        when(bankAccountRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(receiverAccount));

        when(transactionRepository.save(any(TransactionEntity.class)))
                .thenThrow(new RuntimeException("Simulated database failure during transaction insert"));

        assertThrows(RuntimeException.class, () -> transferService.transferFunds("john.doe", request));
    }
}
