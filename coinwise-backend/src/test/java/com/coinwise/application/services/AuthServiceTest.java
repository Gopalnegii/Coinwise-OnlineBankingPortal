package com.coinwise.application.services;

import com.coinwise.application.dto.request.LoginRequest;
import com.coinwise.application.dto.response.AuthResponse;
import com.coinwise.domain.exceptions.UnauthorizedOperationException;
import com.coinwise.infrastructure.persistence.entities.RoleEntity;
import com.coinwise.infrastructure.persistence.entities.UserEntity;
import com.coinwise.infrastructure.persistence.repositories.JpaUserRepository;
import com.coinwise.infrastructure.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private JpaUserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private JwtUtil jwtUtil;
    private AuthService authService;

    private UserEntity testUser;
    private RoleEntity customerRole;

    @BeforeEach
    void setUp() {
        customerRole = new RoleEntity(3L, "CUSTOMER");
        testUser = new UserEntity(1L, "john.doe", "john.doe@email.com", "hashed_pw", customerRole, "ACTIVE", LocalDateTime.now());

        // Use real JwtUtil instance to avoid JDK 25 ByteBuddy retransformation of concrete final types
        jwtUtil = new JwtUtil("404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970", 86400000L);
        authService = new AuthService(userRepository, passwordEncoder, jwtUtil);
    }

    @Test
    @DisplayName("Valid login - returns JWT token and user details")
    void testValidLogin() {
        LoginRequest request = new LoginRequest("john.doe", "Password123");

        when(userRepository.findByUsernameOrEmail("john.doe", "john.doe"))
                .thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("Password123", "hashed_pw"))
                .thenReturn(true);

        AuthResponse response = authService.login(request);

        assertNotNull(response);
        assertNotNull(response.getToken());
        assertTrue(jwtUtil.validateToken(response.getToken()));
        assertEquals("john.doe", jwtUtil.getUsernameFromToken(response.getToken()));
        assertEquals("Bearer", response.getTokenType());
        assertEquals("john.doe", response.getUsername());
        assertEquals("CUSTOMER", response.getRole());
        verify(userRepository).findByUsernameOrEmail("john.doe", "john.doe");
    }

    @Test
    @DisplayName("Invalid password - throws BadCredentialsException")
    void testInvalidPassword() {
        LoginRequest request = new LoginRequest("john.doe", "WrongPassword");

        when(userRepository.findByUsernameOrEmail("john.doe", "john.doe"))
                .thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("WrongPassword", "hashed_pw"))
                .thenReturn(false);

        assertThrows(BadCredentialsException.class, () -> authService.login(request));
    }

    @Test
    @DisplayName("Non-existent user - throws BadCredentialsException")
    void testNonExistentUser() {
        LoginRequest request = new LoginRequest("ghost.user", "Password123");

        when(userRepository.findByUsernameOrEmail("ghost.user", "ghost.user"))
                .thenReturn(Optional.empty());

        assertThrows(BadCredentialsException.class, () -> authService.login(request));
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    @Test
    @DisplayName("Inactive user - throws UnauthorizedOperationException")
    void testInactiveUser() {
        testUser.setStatus("INACTIVE");
        LoginRequest request = new LoginRequest("john.doe", "Password123");

        when(userRepository.findByUsernameOrEmail("john.doe", "john.doe"))
                .thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("Password123", "hashed_pw"))
                .thenReturn(true);

        UnauthorizedOperationException ex = assertThrows(
                UnauthorizedOperationException.class, () -> authService.login(request));
        assertTrue(ex.getMessage().contains("INACTIVE"));
    }
}
