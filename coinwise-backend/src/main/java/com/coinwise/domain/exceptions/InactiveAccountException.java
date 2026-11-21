package com.coinwise.domain.exceptions;

public class InactiveAccountException extends CoinwiseException {
    public InactiveAccountException(String message) {
        super(message);
    }
}
