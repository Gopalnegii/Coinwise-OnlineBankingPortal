-- ============================================================
-- Coinwise Online Banking Portal
-- Script 04: Create Indexes
-- Oracle Database 11g Compatible
-- ============================================================
-- Indexes are created for:
--   - Foreign key columns (prevent full table locks on deletes)
--   - Frequently searched/filtered columns
--
-- NOT created for columns that already have implicit indexes:
--   - Primary Key columns (PK_* constraints)
--   - UNIQUE columns (UQ_* constraints):
--       * ROLE.RoleName
--       * USERS.Username
--       * USERS.Email
--       * CUSTOMER.UserId
--       * BANK_ACCOUNT.CustomerId
--       * BANK_ACCOUNT.AccountNumber
-- ============================================================

-- ============================================================
-- INDEX: IDX_USERS_ROLE_ID
-- Purpose: FK lookup on USERS.RoleId
-- Used when: Querying users by role, joining ROLE to USERS
-- ============================================================
CREATE INDEX IDX_USERS_ROLE_ID ON USERS(RoleId);

-- ============================================================
-- INDEX: IDX_CUSTOMER_FULLNAME
-- Purpose: Customer search by name
-- Used when: Bank Officers search customers by name
-- ============================================================
CREATE INDEX IDX_CUSTOMER_FULLNAME ON CUSTOMER(UPPER(FullName));

-- ============================================================
-- INDEX: IDX_CUSTOMER_PHONE
-- Purpose: Customer search by phone number
-- Used when: Bank Officers search customers by phone
-- ============================================================
CREATE INDEX IDX_CUSTOMER_PHONE ON CUSTOMER(Phone);

-- ============================================================
-- INDEX: IDX_TXN_SENDER_ACCOUNT
-- Purpose: FK lookup + transaction history by sender
-- Used when: Retrieving outgoing transactions for an account
-- ============================================================
CREATE INDEX IDX_TXN_SENDER_ACCOUNT ON TRANSACTIONS(SenderAccountId);

-- ============================================================
-- INDEX: IDX_TXN_RECEIVER_ACCOUNT
-- Purpose: FK lookup + transaction history by receiver
-- Used when: Retrieving incoming transactions for an account
-- ============================================================
CREATE INDEX IDX_TXN_RECEIVER_ACCOUNT ON TRANSACTIONS(ReceiverAccountId);

-- ============================================================
-- INDEX: IDX_TXN_DATE
-- Purpose: Transaction filtering by date range
-- Used when: Querying transactions between two dates
-- ============================================================
CREATE INDEX IDX_TXN_DATE ON TRANSACTIONS(TransactionDate);

-- ============================================================
-- Verification: List all indexes (excluding system-generated)
-- ============================================================
SELECT index_name, table_name, uniqueness
FROM user_indexes
WHERE index_name NOT LIKE 'SYS_%'
ORDER BY table_name, index_name;
