package com.coinwise.infrastructure.seeder;

import com.coinwise.domain.enums.RoleType;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaRoleRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@Order(1)
public class DatabaseSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseSeeder.class);

    private final JpaRoleRepository roleRepository;
    private final JpaUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${SUPERADMIN_USERNAME:}")
    private String superAdminUsername;

    @Value("${SUPERADMIN_EMAIL:}")
    private String superAdminEmail;

    @Value("${SUPERADMIN_PASSWORD:}")
    private String superAdminPassword;

    public DatabaseSeeder(
            JpaRoleRepository roleRepository,
            JpaUserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Verifying database roles...");

        RoleEntity superAdminRole = ensureRole(RoleType.SUPER_ADMIN.name());
        ensureRole(RoleType.BANK_OFFICER.name());
        ensureRole(RoleType.CUSTOMER.name());

        log.info("Role verification complete.");

        bootstrapSuperAdmin(superAdminRole);
    }

    private RoleEntity ensureRole(String roleName) {
        return roleRepository.findByRoleName(roleName)
                .orElseGet(() -> {
                    log.info("Creating missing role: {}", roleName);
                    return roleRepository.save(new RoleEntity(roleName));
                });
    }

    private void bootstrapSuperAdmin(RoleEntity superAdminRole) {
        if (userRepository.existsByRoleRoleName(RoleType.SUPER_ADMIN.name())) {
            return;
        }

        if (superAdminUsername.isBlank() || superAdminEmail.isBlank() || superAdminPassword.isBlank()) {
            log.info("No SUPER_ADMIN user found and SUPERADMIN_* env vars not set; skipping bootstrap.");
            return;
        }

        if (userRepository.existsByUsername(superAdminUsername.trim())
                || userRepository.existsByEmail(superAdminEmail.trim())) {
            log.warn("Cannot bootstrap SUPER_ADMIN: username or email already exists.");
            return;
        }

        UserEntity admin = new UserEntity();
        admin.setUsername(superAdminUsername.trim());
        admin.setEmail(superAdminEmail.trim());
        admin.setPasswordHash(passwordEncoder.encode(superAdminPassword));
        admin.setRole(superAdminRole);
        admin.setStatus("ACTIVE");
        admin.setCreatedAt(LocalDateTime.now());

        userRepository.save(admin);
        log.info("Bootstrapped SUPER_ADMIN user: {}", admin.getUsername());
    }
}
