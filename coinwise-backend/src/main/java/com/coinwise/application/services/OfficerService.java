package com.coinwise.application.services;

import com.coinwise.application.dto.request.CreateOfficerRequest;
import com.coinwise.application.dto.response.UserResponse;
import com.coinwise.domain.enums.RoleType;
import com.coinwise.domain.enums.UserStatus;
import com.coinwise.domain.exceptions.DuplicateResourceException;
import com.coinwise.domain.exceptions.ResourceNotFoundException;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaRoleRepository;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class OfficerService {

    private static final Logger log = LoggerFactory.getLogger(OfficerService.class);

    private final JpaUserRepository userRepository;
    private final JpaRoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public OfficerService(
            JpaUserRepository userRepository,
            JpaRoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse createOfficer(CreateOfficerRequest request) {
        log.info("Super Admin creating bank officer with username: {}", request.getUsername());

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException("Username '" + request.getUsername() + "' is already in use.");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email '" + request.getEmail() + "' is already in use.");
        }

        RoleEntity officerRole = roleRepository.findByRoleName(RoleType.BANK_OFFICER.name())
                .orElseThrow(() -> new ResourceNotFoundException("Role BANK_OFFICER not found in database."));

        UserEntity officer = new UserEntity();
        officer.setUsername(request.getUsername());
        officer.setEmail(request.getEmail());
        officer.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        officer.setRole(officerRole);
        officer.setStatus(UserStatus.ACTIVE.name());
        officer.setCreatedAt(LocalDateTime.now());

        UserEntity saved = userRepository.save(officer);
        log.info("Bank officer created successfully with UserId: {}", saved.getUserId());

        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllOfficers(String search) {
        List<UserEntity> officers;
        if (org.springframework.util.StringUtils.hasText(search)) {
            officers = userRepository.searchByRoleAndQuery(RoleType.BANK_OFFICER.name(), search.trim());
        } else {
            officers = userRepository.findByRoleRoleName(RoleType.BANK_OFFICER.name());
        }

        return officers.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private UserResponse mapToResponse(UserEntity user) {
        return new UserResponse(
                user.getUserId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole().getRoleName(),
                user.getStatus(),
                user.getCreatedAt()
        );
    }
}
