-- ============================================================
-- Coinwise Online Banking Portal
-- Script 02: Create Sequences
-- Oracle Database 11g Compatible
-- ============================================================
-- Oracle 11g does not support GENERATED AS IDENTITY.
-- Sequences are used for automatic primary key generation.
-- Each table has a dedicated sequence.
-- ============================================================

-- Drop existing sequences (safe re-run)
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE ROLE_SEQ'; EXCEPTION WHEN OTHERS THEN IF SQLCODE != -2289 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE USERS_SEQ'; EXCEPTION WHEN OTHERS THEN IF SQLCODE != -2289 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE CUSTOMER_SEQ'; EXCEPTION WHEN OTHERS THEN IF SQLCODE != -2289 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE BANK_ACCOUNT_SEQ'; EXCEPTION WHEN OTHERS THEN IF SQLCODE != -2289 THEN RAISE; END IF; END;
/
BEGIN EXECUTE IMMEDIATE 'DROP SEQUENCE TRANSACTION_SEQ'; EXCEPTION WHEN OTHERS THEN IF SQLCODE != -2289 THEN RAISE; END IF; END;
/

-- ============================================================
-- SEQUENCE: ROLE_SEQ
-- For ROLE.RoleId
-- Starts at 1; roles are few and static.
-- ============================================================
CREATE SEQUENCE ROLE_SEQ
    START WITH 1
    INCREMENT BY 1
    NOCACHE
    NOCYCLE;

-- ============================================================
-- SEQUENCE: USERS_SEQ
-- For USERS.UserId
-- Starts at 1; cache 20 for performance.
-- ============================================================
CREATE SEQUENCE USERS_SEQ
    START WITH 1
    INCREMENT BY 1
    CACHE 20
    NOCYCLE;

-- ============================================================
-- SEQUENCE: CUSTOMER_SEQ
-- For CUSTOMER.CustomerId
-- ============================================================
CREATE SEQUENCE CUSTOMER_SEQ
    START WITH 1
    INCREMENT BY 1
    CACHE 20
    NOCYCLE;

-- ============================================================
-- SEQUENCE: BANK_ACCOUNT_SEQ
-- For BANK_ACCOUNT.AccountId
-- ============================================================
CREATE SEQUENCE BANK_ACCOUNT_SEQ
    START WITH 1
    INCREMENT BY 1
    CACHE 20
    NOCYCLE;

-- ============================================================
-- SEQUENCE: TRANSACTION_SEQ
-- For TRANSACTIONS.TransactionId
-- ============================================================
CREATE SEQUENCE TRANSACTION_SEQ
    START WITH 1
    INCREMENT BY 1
    CACHE 20
    NOCYCLE;

-- ============================================================
-- Verification: List all created sequences
-- ============================================================
SELECT sequence_name, min_value, max_value, increment_by, cache_size
FROM user_sequences
ORDER BY sequence_name;
