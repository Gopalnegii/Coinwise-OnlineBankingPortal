package com.coinwise.domain.exceptions;

public class SameAccountException extends CoinwiseException {
    public SameAccountException(String message) {
        super(message);
    }
}
