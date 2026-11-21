package com.coinwise.infrastructure.persistence.repositories;

import com.coinwise.infrastructure.persistence.entities.BankAccountEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface JpaBankAccountRepository extends JpaRepository<BankAccountEntity, Long> {

    Optional<BankAccountEntity> findByCustomerCustomerId(Long customerId);

    Optional<BankAccountEntity> findByCustomerUserUsername(String username);

    Optional<BankAccountEntity> findByAccountNumber(String accountNumber);

    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM BankAccountEntity b WHERE b.customer.customerId = :customerId")
    boolean existsByCustomerCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END FROM BankAccountEntity b WHERE b.accountNumber = :accountNumber")
    boolean existsByAccountNumber(@Param("accountNumber") String accountNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ba FROM BankAccountEntity ba WHERE ba.accountId = :accountId")
    Optional<BankAccountEntity> findByIdForUpdate(@Param("accountId") Long accountId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ba FROM BankAccountEntity ba WHERE ba.accountNumber = :accountNumber")
    Optional<BankAccountEntity> findByAccountNumberForUpdate(@Param("accountNumber") String accountNumber);
}
