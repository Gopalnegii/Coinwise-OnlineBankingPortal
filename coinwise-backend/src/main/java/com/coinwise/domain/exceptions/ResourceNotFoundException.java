package com.coinwise.domain.exceptions;

public class ResourceNotFoundException extends CoinwiseException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
