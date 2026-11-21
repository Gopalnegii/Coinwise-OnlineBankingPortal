package com.coinwise.domain.exceptions;

public class InvalidTransferException extends CoinwiseException {
    public InvalidTransferException(String message) {
        super(message);
    }
}
