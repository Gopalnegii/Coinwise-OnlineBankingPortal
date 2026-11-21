package com.coinwise.domain.exceptions;

public class CoinwiseException extends RuntimeException {
    public CoinwiseException(String message) {
        super(message);
    }

    public CoinwiseException(String message, Throwable cause) {
        super(message, cause);
    }
}
