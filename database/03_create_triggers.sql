-- ============================================================
-- Coinwise Online Banking Portal
-- Script 03: Create Triggers
-- Oracle Database 11g Compatible
-- ============================================================
-- BEFORE INSERT triggers auto-populate primary keys from
-- sequences. This is the Oracle 11g pattern since
-- GENERATED AS IDENTITY is not available.
--
-- CreatedAt columns use DEFAULT SYSTIMESTAMP in table
-- definitions, so triggers only handle ID generation.
-- ============================================================

-- ============================================================
-- TRIGGER: TRG_ROLE_BI
-- Auto-populates ROLE.RoleId from ROLE_SEQ
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_ROLE_BI
    BEFORE INSERT ON ROLE
    FOR EACH ROW
BEGIN
    IF :NEW.RoleId IS NULL THEN
        SELECT ROLE_SEQ.NEXTVAL INTO :NEW.RoleId FROM DUAL;
    END IF;
END;
/

-- ============================================================
-- TRIGGER: TRG_USERS_BI
-- Auto-populates USERS.UserId from USERS_SEQ
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_USERS_BI
    BEFORE INSERT ON USERS
    FOR EACH ROW
BEGIN
    IF :NEW.UserId IS NULL THEN
        SELECT USERS_SEQ.NEXTVAL INTO :NEW.UserId FROM DUAL;
    END IF;
END;
/

-- ============================================================
-- TRIGGER: TRG_CUSTOMER_BI
-- Auto-populates CUSTOMER.CustomerId from CUSTOMER_SEQ
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_CUSTOMER_BI
    BEFORE INSERT ON CUSTOMER
    FOR EACH ROW
BEGIN
    IF :NEW.CustomerId IS NULL THEN
        SELECT CUSTOMER_SEQ.NEXTVAL INTO :NEW.CustomerId FROM DUAL;
    END IF;
END;
/

-- ============================================================
-- TRIGGER: TRG_BANK_ACCOUNT_BI
-- Auto-populates BANK_ACCOUNT.AccountId from BANK_ACCOUNT_SEQ
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_BANK_ACCOUNT_BI
    BEFORE INSERT ON BANK_ACCOUNT
    FOR EACH ROW
BEGIN
    IF :NEW.AccountId IS NULL THEN
        SELECT BANK_ACCOUNT_SEQ.NEXTVAL INTO :NEW.AccountId FROM DUAL;
    END IF;
END;
/

-- ============================================================
-- TRIGGER: TRG_TRANSACTION_BI
-- Auto-populates TRANSACTIONS.TransactionId from TRANSACTION_SEQ
-- ============================================================
CREATE OR REPLACE TRIGGER TRG_TRANSACTION_BI
    BEFORE INSERT ON TRANSACTIONS
    FOR EACH ROW
BEGIN
    IF :NEW.TransactionId IS NULL THEN
        SELECT TRANSACTION_SEQ.NEXTVAL INTO :NEW.TransactionId FROM DUAL;
    END IF;
END;
/

-- ============================================================
-- Verification: List all created triggers
-- ============================================================
SELECT trigger_name, table_name, triggering_event, status
FROM user_triggers
ORDER BY table_name;
