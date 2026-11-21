package com.coinwise.infrastructure.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {

    private JwtUtil jwtUtil;
    private static final String SECRET = "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970";
    private static final long EXPIRATION_MS = 3600000L;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil(SECRET, EXPIRATION_MS);
    }

    @Test
    @DisplayName("Generate token and extract subject")
    void testGenerateAndValidateToken() {
        String token = jwtUtil.generateToken(1L, "john.doe", "john@email.com", "CUSTOMER");

        assertNotNull(token);
        assertTrue(jwtUtil.validateToken(token));
        assertEquals("john.doe", jwtUtil.getUsernameFromToken(token));
    }

    @Test
    @DisplayName("Invalid token fails validation")
    void testInvalidTokenFails() {
        assertFalse(jwtUtil.validateToken("invalid.jwt.token.string"));
    }

    @Test
    @DisplayName("Token claims contain role with prefix")
    void testTokenClaimsContainRole() {
        String token = jwtUtil.generateToken(2L, "officer1", "off@email.com", "BANK_OFFICER");

        var claims = jwtUtil.getClaimsFromToken(token);
        assertNotNull(claims);
        assertEquals("ROLE_BANK_OFFICER", claims.get("role"));
        assertEquals(2, ((Number) claims.get("userId")).intValue());
    }
}
