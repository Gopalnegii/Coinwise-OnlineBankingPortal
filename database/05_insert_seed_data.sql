-- ============================================================
-- Coinwise Online Banking Portal
-- Script 05: Insert Seed Data
-- Oracle Database 11g Compatible
-- ============================================================
-- Seed data includes:
--   - 3 Role records (SUPER_ADMIN, BANK_OFFICER, CUSTOMER)
--   - 1 Bank Officer user
--   - 3 Customer users
--   - 3 Customer profiles
--   - 3 Bank accounts
--   - 4 Sample transactions
--
-- IMPORTANT:
--   - Super Admin is NOT seeded here. It must be provisioned
--     through the Spring Boot startup initializer.
--   - Passwords below are BCrypt hashes (cost factor 10).
--   - Bank Officer password: Officer@123
--   - Customer passwords:    Customer@123
--   - In production, use unique strong passwords per user.
-- ============================================================

-- ============================================================
-- SEED: ROLE table
-- These are the only three roles in the application.
-- ============================================================
INSERT INTO ROLE (RoleId, RoleName) VALUES (1, 'SUPER_ADMIN');
INSERT INTO ROLE (RoleId, RoleName) VALUES (2, 'BANK_OFFICER');
INSERT INTO ROLE (RoleId, RoleName) VALUES (3, 'CUSTOMER');

-- Advance the ROLE_SEQ past the manually inserted IDs
-- to prevent conflicts with future inserts
BEGIN
    WHILE ROLE_SEQ.NEXTVAL < 3 LOOP
        NULL;
    END LOOP;
END;
/

-- ============================================================
-- SEED: USERS table
-- 1 Bank Officer + 3 Customers
-- BCrypt hashes generated with cost factor 10
-- ============================================================

-- Bank Officer (Password: Officer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (1, 'officer1', 'officer1@coinwise.com',
        '$2a$10$Zs918cs9wNXX5Fp7wz5FsuFeTR2npVPU7W8LXjbpIQ0wfKBh93GM2',
        2, 'ACTIVE', SYSTIMESTAMP);

-- Customer 1: John Doe (Password: Customer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (2, 'john.doe', 'john.doe@email.com',
        '$2a$10$cvwJVj1vFpDF89emvi7FK.W62s5TDBzA1jEOTRbp/YvOR6oWpW8P.',
        3, 'ACTIVE', SYSTIMESTAMP);

-- Customer 2: Jane Smith (Password: Customer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (3, 'jane.smith', 'jane.smith@email.com',
        '$2a$10$1RvGfyDEvqdZ5BsCPuFeZ.ddxJQY75UzntwXMzCzlRwKHucLKVgoC',
        3, 'ACTIVE', SYSTIMESTAMP);

-- Customer 3: Mike Wilson (Password: Customer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (4, 'mike.wilson', 'mike.wilson@email.com',
        '$2a$10$FKcHBC/e4cAZngU/p22Fw.NCCdd1ox/lJa/8RJ6REhjDtk4e/ajTG',
        3, 'ACTIVE', SYSTIMESTAMP);

-- Advance USERS_SEQ past manually inserted IDs
DECLARE
    v_dummy NUMBER;
BEGIN
    FOR i IN 1..4 LOOP
        SELECT USERS_SEQ.NEXTVAL INTO v_dummy FROM DUAL;
    END LOOP;
END;
/

-- ============================================================
-- SEED: CUSTOMER table
-- 3 Customer profiles linked to their USERS records
-- ============================================================
INSERT INTO CUSTOMER (CustomerId, UserId, FullName, Phone, Address, DateOfBirth, CreatedAt)
VALUES (1, 2, 'John Doe', '9876543210', '123 Main Street, Mumbai, Maharashtra 400001',
        TO_DATE('1990-05-15', 'YYYY-MM-DD'), SYSTIMESTAMP);

INSERT INTO CUSTOMER (CustomerId, UserId, FullName, Phone, Address, DateOfBirth, CreatedAt)
VALUES (2, 3, 'Jane Smith', '9876543211', '456 Park Avenue, Delhi, Delhi 110001',
        TO_DATE('1992-08-22', 'YYYY-MM-DD'), SYSTIMESTAMP);

INSERT INTO CUSTOMER (CustomerId, UserId, FullName, Phone, Address, DateOfBirth, CreatedAt)
VALUES (3, 4, 'Mike Wilson', '9876543212', '789 Lake Road, Bangalore, Karnataka 560001',
        TO_DATE('1988-12-03', 'YYYY-MM-DD'), SYSTIMESTAMP);

-- Advance CUSTOMER_SEQ
DECLARE
    v_dummy NUMBER;
BEGIN
    FOR i IN 1..3 LOOP
        SELECT CUSTOMER_SEQ.NEXTVAL INTO v_dummy FROM DUAL;
    END LOOP;
END;
/

-- ============================================================
-- SEED: BANK_ACCOUNT table
-- 3 Bank accounts, one per customer
-- ============================================================
INSERT INTO BANK_ACCOUNT (AccountId, CustomerId, AccountNumber, Balance, Status, CreatedAt)
VALUES (1, 1, 'CW1000000001', 50000.00, 'ACTIVE', SYSTIMESTAMP);

INSERT INTO BANK_ACCOUNT (AccountId, CustomerId, AccountNumber, Balance, Status, CreatedAt)
VALUES (2, 2, 'CW1000000002', 75000.00, 'ACTIVE', SYSTIMESTAMP);

INSERT INTO BANK_ACCOUNT (AccountId, CustomerId, AccountNumber, Balance, Status, CreatedAt)
VALUES (3, 3, 'CW1000000003', 30000.00, 'ACTIVE', SYSTIMESTAMP);

-- Advance BANK_ACCOUNT_SEQ
DECLARE
    v_dummy NUMBER;
BEGIN
    FOR i IN 1..3 LOOP
        SELECT BANK_ACCOUNT_SEQ.NEXTVAL INTO v_dummy FROM DUAL;
    END LOOP;
END;
/

-- ============================================================
-- SEED: TRANSACTIONS table
-- 4 Sample successful fund transfers
-- Balances after all transactions:
--   John Doe:   50000 - 5000 + 1500 - 2000 = 44500.00
--   Jane Smith:  75000 + 5000 - 3000        = 77000.00
--   Mike Wilson: 30000 + 3000 - 1500 + 2000 = 33500.00
-- ============================================================

-- Transaction 1: John Doe -> Jane Smith (Rs. 5,000)
INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (1, 1, 2, 5000.00, SYSTIMESTAMP - INTERVAL '5' DAY, 'Monthly rent payment');

-- Transaction 2: Jane Smith -> Mike Wilson (Rs. 3,000)
INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (2, 2, 3, 3000.00, SYSTIMESTAMP - INTERVAL '3' DAY, 'Shared expense settlement');

-- Transaction 3: Mike Wilson -> John Doe (Rs. 1,500)
INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (3, 3, 1, 1500.00, SYSTIMESTAMP - INTERVAL '2' DAY, 'Book purchase reimbursement');

-- Transaction 4: John Doe -> Mike Wilson (Rs. 2,000)
INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (4, 1, 3, 2000.00, SYSTIMESTAMP - INTERVAL '1' DAY, 'Dinner split');

-- Advance TRANSACTION_SEQ
DECLARE
    v_dummy NUMBER;
BEGIN
    FOR i IN 1..4 LOOP
        SELECT TRANSACTION_SEQ.NEXTVAL INTO v_dummy FROM DUAL;
    END LOOP;
END;
/

-- ============================================================
-- Update account balances to reflect seed transactions
-- In production, balances are updated atomically via Spring Boot.
-- Here we set final balances for consistency.
-- ============================================================
UPDATE BANK_ACCOUNT SET Balance = 44500.00 WHERE AccountId = 1;
UPDATE BANK_ACCOUNT SET Balance = 77000.00 WHERE AccountId = 2;
UPDATE BANK_ACCOUNT SET Balance = 33500.00 WHERE AccountId = 3;

COMMIT;

-- ============================================================
-- Verification: Show all seeded data
-- ============================================================
PROMPT === ROLES ===
SELECT * FROM ROLE ORDER BY RoleId;

PROMPT === USERS ===
SELECT UserId, Username, Email, RoleId, Status FROM USERS ORDER BY UserId;

PROMPT === CUSTOMERS ===
SELECT CustomerId, UserId, FullName, Phone FROM CUSTOMER ORDER BY CustomerId;

PROMPT === BANK ACCOUNTS ===
SELECT AccountId, CustomerId, AccountNumber, Balance, Status FROM BANK_ACCOUNT ORDER BY AccountId;

PROMPT === TRANSACTIONS ===
SELECT TransactionId, SenderAccountId, ReceiverAccountId, Amount,
       TO_CHAR(TransactionDate, 'YYYY-MM-DD HH24:MI:SS') AS TxnDate,
       Description
FROM TRANSACTIONS ORDER BY TransactionId;
