package com.coinwise.domain.exceptions;

public class InsufficientBalanceException extends CoinwiseException {
    public InsufficientBalanceException(String message) {
        super(message);
    }
}
