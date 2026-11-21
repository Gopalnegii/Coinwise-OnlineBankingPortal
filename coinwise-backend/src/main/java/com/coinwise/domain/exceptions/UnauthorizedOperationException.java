package com.coinwise.domain.exceptions;

public class UnauthorizedOperationException extends CoinwiseException {
    public UnauthorizedOperationException(String message) {
        super(message);
    }
}
