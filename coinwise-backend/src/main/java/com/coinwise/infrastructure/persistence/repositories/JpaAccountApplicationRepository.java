package com.coinwise.infrastructure.persistence.repositories;

import com.coinwise.infrastructure.persistence.entities.AccountApplicationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JpaAccountApplicationRepository extends JpaRepository<AccountApplicationEntity, Long> {

    List<AccountApplicationEntity> findAllByOrderByCreatedAtDesc();

    List<AccountApplicationEntity> findByStatusOrderByCreatedAtDesc(String status);

    boolean existsByUsernameIgnoreCaseAndStatus(String username, String status);

    boolean existsByEmailIgnoreCaseAndStatus(String email, String status);
}
