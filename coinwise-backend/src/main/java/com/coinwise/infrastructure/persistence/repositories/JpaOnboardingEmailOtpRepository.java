package com.coinwise.infrastructure.persistence.repositories;

import com.coinwise.infrastructure.persistence.entities.OnboardingEmailOtpEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JpaOnboardingEmailOtpRepository extends JpaRepository<OnboardingEmailOtpEntity, Long> {

    Optional<OnboardingEmailOtpEntity> findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(String email);

    List<OnboardingEmailOtpEntity> findByEmailIgnoreCaseAndUsedFalse(String email);
}
