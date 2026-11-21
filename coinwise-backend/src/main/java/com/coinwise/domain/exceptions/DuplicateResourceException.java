package com.coinwise.domain.exceptions;

public class DuplicateResourceException extends CoinwiseException {
    public DuplicateResourceException(String message) {
        super(message);
    }
}
