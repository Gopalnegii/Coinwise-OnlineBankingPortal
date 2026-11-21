package com.coinwise.infrastructure.seeder;

import com.coinwise.domain.enums.RoleType;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaRoleRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(1)
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSeeder.class);

    private final JpaRoleRepository roleRepository;

    public DatabaseSeeder(JpaRoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Verifying database roles...");

        // Ensure required roles exist in the database
        ensureRole(RoleType.SUPER_ADMIN.name());
        ensureRole(RoleType.BANK_OFFICER.name());
        ensureRole(RoleType.CUSTOMER.name());

        log.info("Role verification complete.");
    }

    private RoleEntity ensureRole(String roleName) {
        return roleRepository.findByRoleName(roleName)
                .orElseGet(() -> {
                    log.info("Creating missing role: {}", roleName);
                    return roleRepository.save(new RoleEntity(roleName));
                });
    }
}
