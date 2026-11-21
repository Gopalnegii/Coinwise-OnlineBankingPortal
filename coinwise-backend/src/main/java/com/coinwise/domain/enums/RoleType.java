package com.coinwise.domain.enums;

public enum RoleType {
    SUPER_ADMIN,
    BANK_OFFICER,
    CUSTOMER;

    public String getAuthority() {
        return "ROLE_" + this.name();
    }
}
