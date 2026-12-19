package com.coinwise.application.services;

import com.coinwise.domain.exceptions.InvalidTransferException;

import java.time.LocalDate;
import java.time.Period;

public final class KycUtil {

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

    public static String maskIdNumber(String idType, String rawNumber) {
        if (rawNumber == null || rawNumber.isBlank()) {
            return null;
        }
        String cleaned = rawNumber.replaceAll("\\s+", "").toUpperCase();
        if (cleaned.length() < 4) {
            throw new InvalidTransferException("KYC ID number must be at least 4 characters.");
        }
        String last4 = cleaned.substring(cleaned.length() - 4);
        if ("AADHAAR".equalsIgnoreCase(idType)) {
            return "XXXX-XXXX-" + last4;
        }
        if ("PAN".equalsIgnoreCase(idType)) {
            return "XXXXXX" + last4;
        }
        return "XXXX" + last4;
    }
}
