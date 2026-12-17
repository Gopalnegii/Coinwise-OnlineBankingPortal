-- ============================================================
-- Coinwise Online Banking Portal - PostgreSQL Seed Data
-- Idempotent seed data for initial deployment
-- ============================================================

INSERT INTO ROLE (RoleId, RoleName) VALUES (1, 'SUPER_ADMIN') ON CONFLICT (RoleId) DO NOTHING;
INSERT INTO ROLE (RoleId, RoleName) VALUES (2, 'BANK_OFFICER') ON CONFLICT (RoleId) DO NOTHING;
INSERT INTO ROLE (RoleId, RoleName) VALUES (3, 'CUSTOMER') ON CONFLICT (RoleId) DO NOTHING;

-- Bank Officer (Password: Officer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (1, 'officer1', 'officer1@coinwise.com',
        '$2a$10$Zs918cs9wNXX5Fp7wz5FsuFeTR2npVPU7W8LXjbpIQ0wfKBh93GM2',
        2, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (UserId) DO NOTHING;

-- Customer 1: John Doe (Password: Customer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (2, 'john.doe', 'john.doe@email.com',
        '$2a$10$cvwJVj1vFpDF89emvi7FK.W62s5TDBzA1jEOTRbp/YvOR6oWpW8P.',
        3, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (UserId) DO NOTHING;

-- Customer 2: Jane Smith (Password: Customer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (3, 'jane.smith', 'jane.smith@email.com',
        '$2a$10$1RvGfyDEvqdZ5BsCPuFeZ.ddxJQY75UzntwXMzCzlRwKHucLKVgoC',
        3, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (UserId) DO NOTHING;

-- Customer 3: Mike Wilson (Password: Customer@123)
INSERT INTO USERS (UserId, Username, Email, PasswordHash, RoleId, Status, CreatedAt)
VALUES (4, 'mike.wilson', 'mike.wilson@email.com',
        '$2a$10$FKcHBC/e4cAZngU/p22Fw.NCCdd1ox/lJa/8RJ6REhjDtk4e/ajTG',
        3, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (UserId) DO NOTHING;

-- Customer profiles
INSERT INTO CUSTOMER (CustomerId, UserId, FullName, Phone, Address, DateOfBirth, CreatedAt)
VALUES (1, 2, 'John Doe', '9876543210', '123 Main Street, Mumbai, Maharashtra 400001', DATE '1990-05-15', CURRENT_TIMESTAMP)
ON CONFLICT (CustomerId) DO NOTHING;

INSERT INTO CUSTOMER (CustomerId, UserId, FullName, Phone, Address, DateOfBirth, CreatedAt)
VALUES (2, 3, 'Jane Smith', '9876543211', '456 Park Avenue, Delhi, Delhi 110001', DATE '1992-08-22', CURRENT_TIMESTAMP)
ON CONFLICT (CustomerId) DO NOTHING;

INSERT INTO CUSTOMER (CustomerId, UserId, FullName, Phone, Address, DateOfBirth, CreatedAt)
VALUES (3, 4, 'Mike Wilson', '9876543212', '789 Lake Road, Bangalore, Karnataka 560001', DATE '1988-12-03', CURRENT_TIMESTAMP)
ON CONFLICT (CustomerId) DO NOTHING;

-- Bank accounts (balances already reflect the 4 seed transactions below)
INSERT INTO BANK_ACCOUNT (AccountId, CustomerId, AccountNumber, Balance, Status, CreatedAt)
VALUES (1, 1, 'CW1000000001', 44500.00, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (AccountId) DO NOTHING;

INSERT INTO BANK_ACCOUNT (AccountId, CustomerId, AccountNumber, Balance, Status, CreatedAt)
VALUES (2, 2, 'CW1000000002', 77000.00, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (AccountId) DO NOTHING;

INSERT INTO BANK_ACCOUNT (AccountId, CustomerId, AccountNumber, Balance, Status, CreatedAt)
VALUES (3, 3, 'CW1000000003', 33500.00, 'ACTIVE', CURRENT_TIMESTAMP)
ON CONFLICT (AccountId) DO NOTHING;

-- Sample transactions
INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (1, 1, 2, 5000.00, CURRENT_TIMESTAMP - INTERVAL '5 days', 'Monthly rent payment')
ON CONFLICT (TransactionId) DO NOTHING;

INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (2, 2, 3, 3000.00, CURRENT_TIMESTAMP - INTERVAL '3 days', 'Shared expense settlement')
ON CONFLICT (TransactionId) DO NOTHING;

INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (3, 3, 1, 1500.00, CURRENT_TIMESTAMP - INTERVAL '2 days', 'Book purchase reimbursement')
ON CONFLICT (TransactionId) DO NOTHING;

INSERT INTO TRANSACTIONS (TransactionId, SenderAccountId, ReceiverAccountId, Amount, TransactionDate, Description)
VALUES (4, 1, 3, 2000.00, CURRENT_TIMESTAMP - INTERVAL '1 day', 'Dinner split')
ON CONFLICT (TransactionId) DO NOTHING;

-- Ensure sequences are synchronized with existing data
SELECT setval('role_seq', GREATEST((SELECT COALESCE(MAX(roleid), 1) FROM role), 1));
SELECT setval('users_seq', GREATEST((SELECT COALESCE(MAX(userid), 1) FROM users), 1));
SELECT setval('customer_seq', GREATEST((SELECT COALESCE(MAX(customerid), 1) FROM customer), 1));
SELECT setval('bank_account_seq', GREATEST((SELECT COALESCE(MAX(accountid), 1) FROM bank_account), 1));
SELECT setval('transaction_seq', GREATEST((SELECT COALESCE(MAX(transactionid), 1) FROM transactions), 1));
