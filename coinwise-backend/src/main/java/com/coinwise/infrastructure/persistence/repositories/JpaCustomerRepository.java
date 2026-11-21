package com.coinwise.infrastructure.persistence.repositories;

import com.coinwise.infrastructure.persistence.entities.CustomerEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JpaCustomerRepository extends JpaRepository<CustomerEntity, Long> {

    Optional<CustomerEntity> findByUserUserId(Long userId);

    Optional<CustomerEntity> findByUserUsername(String username);

    @Query("SELECT CASE WHEN COUNT(c) > 0 THEN true ELSE false END FROM CustomerEntity c WHERE c.user.userId = :userId")
    boolean existsByUserUserId(@Param("userId") Long userId);

    @Query("SELECT c FROM CustomerEntity c WHERE LOWER(c.fullName) LIKE LOWER(CONCAT('%', :query, '%')) OR c.phone LIKE CONCAT('%', :query, '%')")
    List<CustomerEntity> searchCustomers(@Param("query") String query);
}
