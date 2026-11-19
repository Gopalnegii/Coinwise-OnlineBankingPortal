-- ============================================================
-- Coinwise Online Banking Portal
-- Script 06: Constraints Validation
-- Oracle Database 11g Compatible
-- ============================================================
-- This script verifies all constraints, indexes, triggers, and
-- sequences are correctly created and functional.
-- Run this AFTER executing scripts 01 through 05.
-- ============================================================

SET PAGESIZE 200
SET LINESIZE 200
COLUMN constraint_name FORMAT A35
COLUMN table_name FORMAT A20
COLUMN column_name FORMAT A20
COLUMN constraint_type FORMAT A5
COLUMN search_condition FORMAT A60
COLUMN index_name FORMAT A30
COLUMN trigger_name FORMAT A25
COLUMN r_constraint_name FORMAT A25

-- ============================================================
-- 1. Verify all PRIMARY KEY constraints
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 1. PRIMARY KEY CONSTRAINTS
PROMPT ============================================================
SELECT c.constraint_name, c.table_name, cc.column_name
FROM user_constraints c
JOIN user_cons_columns cc ON c.constraint_name = cc.constraint_name
WHERE c.constraint_type = 'P'
ORDER BY c.table_name;

-- ============================================================
-- 2. Verify all FOREIGN KEY constraints
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 2. FOREIGN KEY CONSTRAINTS
PROMPT ============================================================
SELECT c.constraint_name, c.table_name, cc.column_name,
       c.r_constraint_name AS references_constraint
FROM user_constraints c
JOIN user_cons_columns cc ON c.constraint_name = cc.constraint_name
WHERE c.constraint_type = 'R'
ORDER BY c.table_name;

-- ============================================================
-- 3. Verify all UNIQUE constraints
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 3. UNIQUE CONSTRAINTS
PROMPT ============================================================
SELECT c.constraint_name, c.table_name, cc.column_name
FROM user_constraints c
JOIN user_cons_columns cc ON c.constraint_name = cc.constraint_name
WHERE c.constraint_type = 'U'
ORDER BY c.table_name;

-- ============================================================
-- 4. Verify all CHECK constraints
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 4. CHECK CONSTRAINTS (excluding NOT NULL)
PROMPT ============================================================
SELECT constraint_name, table_name, search_condition
FROM user_constraints
WHERE constraint_type = 'C'
AND constraint_name NOT LIKE 'SYS_%'
ORDER BY table_name;

-- ============================================================
-- 5. Verify all indexes
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 5. INDEXES
PROMPT ============================================================
SELECT i.index_name, i.table_name, i.uniqueness,
       LISTAGG(ic.column_name, ', ') WITHIN GROUP (ORDER BY ic.column_position) AS columns
FROM user_indexes i
JOIN user_ind_columns ic ON i.index_name = ic.index_name
GROUP BY i.index_name, i.table_name, i.uniqueness
ORDER BY i.table_name, i.index_name;

-- ============================================================
-- 6. Verify all triggers
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 6. TRIGGERS
PROMPT ============================================================
SELECT trigger_name, table_name, triggering_event, trigger_type, status
FROM user_triggers
ORDER BY table_name;

-- ============================================================
-- 7. Verify all sequences
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 7. SEQUENCES
PROMPT ============================================================
SELECT sequence_name, last_number, min_value, increment_by, cache_size
FROM user_sequences
ORDER BY sequence_name;

-- ============================================================
-- 8. Verify table row counts
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 8. TABLE ROW COUNTS
PROMPT ============================================================
SELECT 'ROLE' AS table_name, COUNT(*) AS row_count FROM ROLE
UNION ALL
SELECT 'USERS', COUNT(*) FROM USERS
UNION ALL
SELECT 'CUSTOMER', COUNT(*) FROM CUSTOMER
UNION ALL
SELECT 'BANK_ACCOUNT', COUNT(*) FROM BANK_ACCOUNT
UNION ALL
SELECT 'TRANSACTIONS', COUNT(*) FROM TRANSACTIONS;

-- ============================================================
-- 9. Test CHECK constraint: Balance >= 0
--    Expected: ORA-02290 (check constraint violated)
-- ============================================================
PROMPT
PROMPT ============================================================
PROMPT 9. CONSTRAINT TESTS (each should fail with ORA-02290)
PROMPT ============================================================

PROMPT --- Test: Negative balance (should fail) ---
BEGIN
    INSERT INTO BANK_ACCOUNT (AccountId, CustomerId, AccountNumber, Balance, Status)
    VALUES (999, 1, 'TEST_NEG', -100, 'ACTIVE');
    DBMS_OUTPUT.PUT_LINE('FAIL: Negative balance was allowed!');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS: Negative balance rejected - ' || SQLERRM);
END;
/

PROMPT --- Test: Zero amount transaction (should fail) ---
BEGIN
    INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate)
    VALUES (999, 1, 2, 0, SYSTIMESTAMP);
    DBMS_OUTPUT.PUT_LINE('FAIL: Zero amount was allowed!');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS: Zero amount rejected - ' || SQLERRM);
END;
/

PROMPT --- Test: Same sender and receiver (should fail) ---
BEGIN
    INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate)
    VALUES (999, 1, 1, 100, SYSTIMESTAMP);
    DBMS_OUTPUT.PUT_LINE('FAIL: Same account transfer was allowed!');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS: Same account transfer rejected - ' || SQLERRM);
END;
/

PROMPT --- Test: Invalid user status (should fail) ---
BEGIN
    INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status)
    VALUES (999, 'testbad', 'testbad@test.com', 'hash', 1, 'DELETED');
    DBMS_OUTPUT.PUT_LINE('FAIL: Invalid status was allowed!');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS: Invalid status rejected - ' || SQLERRM);
END;
/

PROMPT --- Test: Invalid role name (should fail) ---
BEGIN
    INSERT INTO ROLE (RoleId, RoleName) VALUES (99, 'MANAGER');
    DBMS_OUTPUT.PUT_LINE('FAIL: Invalid role name was allowed!');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS: Invalid role name rejected - ' || SQLERRM);
END;
/

PROMPT --- Test: Duplicate username (should fail) ---
BEGIN
    INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status)
    VALUES (999, 'john.doe', 'unique@test.com', 'hash', 3, 'ACTIVE');
    DBMS_OUTPUT.PUT_LINE('FAIL: Duplicate username was allowed!');
EXCEPTION
    WHEN OTHERS THEN
        DBMS_OUTPUT.PUT_LINE('PASS: Duplicate username rejected - ' || SQLERRM);
END;
/

PROMPT
PROMPT ============================================================
PROMPT CONSTRAINT VALIDATION COMPLETE
PROMPT ============================================================
