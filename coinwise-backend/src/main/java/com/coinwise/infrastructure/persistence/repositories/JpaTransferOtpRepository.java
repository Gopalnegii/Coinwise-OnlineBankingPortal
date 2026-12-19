package com.coinwise.infrastructure.persistence.repositories;

import com.coinwise.infrastructure.persistence.entities.TransferOtpEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JpaTransferOtpRepository extends JpaRepository<TransferOtpEntity, Long> {

    Optional<TransferOtpEntity> findTopByUserUserIdAndUsedFalseOrderByCreatedAtDesc(Long userId);

    List<TransferOtpEntity> findByUserUserIdAndUsedFalse(Long userId);
}
