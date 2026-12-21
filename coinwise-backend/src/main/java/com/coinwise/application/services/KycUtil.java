package com.coinwise.application.services;

import com.coinwise.domain.exceptions.InvalidTransferException;

import java.time.LocalDate;
import java.time.Period;
import java.util.regex.Pattern;

public final class KycUtil {

    private static final Pattern PAN_PATTERN = Pattern.compile("^[A-Z]{5}[0-9]{4}[A-Z]$");
    private static final Pattern AADHAAR_PATTERN = Pattern.compile("^[2-9][0-9]{11}$");
    private static final Pattern PASSPORT_PATTERN = Pattern.compile("^[A-Z][0-9]{7}$");

    // Verhoeff checksum multiplication table
    private static final int[][] D = {
            {0, 1, 2, 3, 4, 5, 6, 7, 8, 9},
            {1, 2, 3, 4, 0, 6, 7, 8, 9, 5},
            {2, 3, 4, 0, 1, 7, 8, 9, 5, 6},
            {3, 4, 0, 1, 2, 8, 9, 5, 6, 7},
            {4, 0, 1, 2, 3, 9, 5, 6, 7, 8},
            {5, 9, 8, 7, 6, 0, 4, 3, 2, 1},
            {6, 5, 9, 8, 7, 1, 0, 4, 3, 2},
            {7, 6, 5, 9, 8, 2, 1, 0, 4, 3},
            {8, 7, 6, 5, 9, 3, 2, 1, 0, 4},
            {9, 8, 7, 6, 5, 4, 3, 2, 1, 0}
    };

    // Verhoeff permutation table
    private static final int[][] P = {
            {0, 1, 2, 3, 4, 5, 6, 7, 8, 9},
            {1, 5, 7, 6, 2, 8, 3, 0, 9, 4},
            {5, 8, 0, 3, 7, 9, 6, 1, 4, 2},
            {8, 9, 1, 6, 0, 4, 3, 5, 2, 7},
            {9, 4, 5, 3, 1, 2, 6, 8, 7, 0},
            {4, 2, 8, 6, 5, 7, 3, 9, 0, 1},
            {2, 7, 9, 3, 8, 0, 6, 4, 1, 5},
            {7, 0, 4, 6, 9, 1, 3, 2, 5, 8}
    };

    private KycUtil() {
    }

    public static void validateAdultAge(LocalDate dateOfBirth) {
        if (dateOfBirth == null) {
            throw new InvalidTransferException("Date of birth is required.");
        }
        int age = Period.between(dateOfBirth, LocalDate.now()).getYears();
        if (age < 18) {
            throw new InvalidTransferException("Customer must be at least 18 years old to open an account.");
        }
    }

    public static String normalizeIdType(String idType) {
        if (idType == null || idType.isBlank()) {
            return null;
        }
        String upper = idType.trim().toUpperCase();
        if (!upper.equals("PAN") && !upper.equals("AADHAAR") && !upper.equals("PASSPORT")) {
            throw new InvalidTransferException("Invalid KYC ID type. Allowed values: PAN, AADHAAR, PASSPORT.");
        }
        return upper;
    }

    public static String validateAndMaskIdNumber(String idType, String rawNumber) {
        if (rawNumber == null || rawNumber.isBlank()) {
            return null;
        }
        String cleaned = rawNumber.replaceAll("[\\s-]+", "").toUpperCase();

        if ("PAN".equalsIgnoreCase(idType)) {
            if (!PAN_PATTERN.matcher(cleaned).matches()) {
                throw new InvalidTransferException("Invalid PAN format. Expected 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).");
            }
            return "XXXXXX" + cleaned.substring(cleaned.length() - 4);
        }

        if ("AADHAAR".equalsIgnoreCase(idType)) {
            if (!AADHAAR_PATTERN.matcher(cleaned).matches() || !isValidVerhoeff(cleaned)) {
                throw new InvalidTransferException("Invalid Aadhaar number. Must be a valid 12-digit number passing Verhoeff checksum.");
            }
            return "XXXX-XXXX-" + cleaned.substring(cleaned.length() - 4);
        }

        if ("PASSPORT".equalsIgnoreCase(idType)) {
            if (!PASSPORT_PATTERN.matcher(cleaned).matches()) {
                throw new InvalidTransferException("Invalid Passport format. Expected 1 letter followed by 7 digits (e.g. A1234567).");
            }
            return "XXXX" + cleaned.substring(cleaned.length() - 4);
        }

        throw new InvalidTransferException("Invalid KYC ID type. Allowed values: PAN, AADHAAR, PASSPORT.");
    }

    public static boolean isValidVerhoeff(String num) {
        int checksum = 0;
        for (int i = 0; i < num.length(); i++) {
            int digit = num.charAt(num.length() - 1 - i) - '0';
            checksum = D[checksum][P[i % 8][digit]];
        }
        return checksum == 0;
    }
}
