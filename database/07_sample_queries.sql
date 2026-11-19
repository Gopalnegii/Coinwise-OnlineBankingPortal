-- ============================================================
-- Coinwise Online Banking Portal
-- Script 07: Sample Queries
-- Oracle Database 11g Compatible
-- ============================================================
-- Contains 14 working SQL queries for common application
-- operations. These queries can be adapted for use in
-- Spring Data JPA repositories or native queries.
-- ============================================================

SET PAGESIZE 100
SET LINESIZE 200
COLUMN Username FORMAT A15
COLUMN Email FORMAT A25
COLUMN FullName FORMAT A20
COLUMN RoleName FORMAT A15
COLUMN AccountNumber FORMAT A15
COLUMN Status FORMAT A10
COLUMN Phone FORMAT A12
COLUMN Description FORMAT A30
COLUMN Address FORMAT A40

-- ============================================================
-- QUERY 1: Login user lookup by username or email
-- Used by: Spring Security UserDetailsService
-- ============================================================
PROMPT
PROMPT === Q1: Login lookup by username ===
SELECT u.UserId, u.Username, u.Email, u.PasswordHash, u.Status,
       r.RoleName
FROM USERS u
JOIN ROLE r ON u.RoleId = r.RoleId
WHERE u.Username = 'john.doe'
   OR u.Email = 'john.doe';

-- ============================================================
-- QUERY 2: Retrieve user details with role
-- Used by: Profile display, admin panels
-- ============================================================
PROMPT
PROMPT === Q2: User details with role ===
SELECT u.UserId, u.Username, u.Email, u.Status,
       r.RoleName, u.CreatedAt
FROM USERS u
JOIN ROLE r ON u.RoleId = r.RoleId
ORDER BY u.UserId;

-- ============================================================
-- QUERY 3: Get Customer profile by UserId
-- Used by: Customer dashboard after login
-- ============================================================
PROMPT
PROMPT === Q3: Customer profile by UserId ===
SELECT c.CustomerId, c.FullName, c.Phone, c.Address,
       TO_CHAR(c.DateOfBirth, 'YYYY-MM-DD') AS DateOfBirth,
       u.Username, u.Email
FROM CUSTOMER c
JOIN USERS u ON c.UserId = u.UserId
WHERE c.UserId = 2;

-- ============================================================
-- QUERY 4: Get Customer account details
-- Used by: Customer account dashboard
-- ============================================================
PROMPT
PROMPT === Q4: Customer account details ===
SELECT c.FullName, c.Phone,
       ba.AccountNumber, ba.Balance, ba.Status AS AccountStatus,
       u.Username, u.Email
FROM CUSTOMER c
JOIN USERS u ON c.UserId = u.UserId
JOIN BANK_ACCOUNT ba ON c.CustomerId = ba.CustomerId
WHERE c.UserId = 2;

-- ============================================================
-- QUERY 5: Get all customers
-- Used by: Bank Officer customer management panel
-- ============================================================
PROMPT
PROMPT === Q5: All customers ===
SELECT c.CustomerId, c.FullName, c.Phone,
       u.Username, u.Email, u.Status AS UserStatus,
       ba.AccountNumber, ba.Balance, ba.Status AS AccountStatus
FROM CUSTOMER c
JOIN USERS u ON c.UserId = u.UserId
LEFT JOIN BANK_ACCOUNT ba ON c.CustomerId = ba.CustomerId
ORDER BY c.CustomerId;

-- ============================================================
-- QUERY 6: Search customers by name, phone, or account number
-- Used by: Bank Officer search functionality
-- ============================================================
PROMPT
PROMPT === Q6: Search customers (keyword: 'John') ===
SELECT c.CustomerId, c.FullName, c.Phone,
       u.Username, u.Email,
       ba.AccountNumber, ba.Balance
FROM CUSTOMER c
JOIN USERS u ON c.UserId = u.UserId
LEFT JOIN BANK_ACCOUNT ba ON c.CustomerId = ba.CustomerId
WHERE UPPER(c.FullName) LIKE UPPER('%John%')
   OR c.Phone LIKE '%John%'
   OR ba.AccountNumber LIKE UPPER('%John%');

-- ============================================================
-- QUERY 7: Get account balance
-- Used by: Balance check before fund transfer
-- ============================================================
PROMPT
PROMPT === Q7: Account balance ===
SELECT ba.AccountNumber, ba.Balance, ba.Status
FROM BANK_ACCOUNT ba
JOIN CUSTOMER c ON ba.CustomerId = c.CustomerId
WHERE c.UserId = 2;

-- ============================================================
-- QUERY 8: Get customer transaction history
-- Used by: Customer transaction history page
-- ============================================================
PROMPT
PROMPT === Q8: Transaction history for account CW1000000001 ===
SELECT t.TransactionId,
       sa.AccountNumber AS SenderAccount,
       ra.AccountNumber AS ReceiverAccount,
       t.Amount,
       TO_CHAR(t.TransactionDate, 'YYYY-MM-DD HH24:MI:SS') AS TxnDate,
       t.Description,
       CASE
           WHEN t.SenderAccountId = ba.AccountId THEN 'DEBIT'
           ELSE 'CREDIT'
       END AS TxnType
FROM TRANSACTIONS t
JOIN BANK_ACCOUNT sa ON t.SenderAccountId = sa.AccountId
JOIN BANK_ACCOUNT ra ON t.ReceiverAccountId = ra.AccountId
CROSS JOIN (SELECT AccountId FROM BANK_ACCOUNT WHERE AccountNumber = 'CW1000000001') ba
WHERE t.SenderAccountId = ba.AccountId
   OR t.ReceiverAccountId = ba.AccountId
ORDER BY t.TransactionDate DESC;

-- ============================================================
-- QUERY 9: Get transactions between two dates
-- Used by: Filtered transaction history
-- ============================================================
PROMPT
PROMPT === Q9: Transactions in date range ===
SELECT t.TransactionId,
       sa.AccountNumber AS SenderAccount,
       ra.AccountNumber AS ReceiverAccount,
       t.Amount,
       TO_CHAR(t.TransactionDate, 'YYYY-MM-DD HH24:MI:SS') AS TxnDate,
       t.Description
FROM TRANSACTIONS t
JOIN BANK_ACCOUNT sa ON t.SenderAccountId = sa.AccountId
JOIN BANK_ACCOUNT ra ON t.ReceiverAccountId = ra.AccountId
WHERE t.TransactionDate BETWEEN
      SYSTIMESTAMP - INTERVAL '30' DAY AND SYSTIMESTAMP
ORDER BY t.TransactionDate DESC;

-- ============================================================
-- QUERY 10: Get all transaction records (Bank Officer / Super Admin)
-- Used by: Admin transaction monitoring
-- ============================================================
PROMPT
PROMPT === Q10: All transactions (admin view) ===
SELECT t.TransactionId,
       sc.FullName AS SenderName,
       sa.AccountNumber AS SenderAccount,
       rc.FullName AS ReceiverName,
       ra.AccountNumber AS ReceiverAccount,
       t.Amount,
       TO_CHAR(t.TransactionDate, 'YYYY-MM-DD HH24:MI:SS') AS TxnDate,
       t.Description
FROM TRANSACTIONS t
JOIN BANK_ACCOUNT sa ON t.SenderAccountId = sa.AccountId
JOIN CUSTOMER sc ON sa.CustomerId = sc.CustomerId
JOIN BANK_ACCOUNT ra ON t.ReceiverAccountId = ra.AccountId
JOIN CUSTOMER rc ON ra.CustomerId = rc.CustomerId
ORDER BY t.TransactionDate DESC;

-- ============================================================
-- QUERY 11: Calculate total incoming amount for an account
-- Used by: Account summary / analytics
-- ============================================================
PROMPT
PROMPT === Q11: Total incoming amount for account CW1000000001 ===
SELECT ba.AccountNumber,
       NVL(SUM(t.Amount), 0) AS TotalIncoming
FROM BANK_ACCOUNT ba
LEFT JOIN TRANSACTIONS t ON t.ReceiverAccountId = ba.AccountId
WHERE ba.AccountNumber = 'CW1000000001'
GROUP BY ba.AccountNumber;

-- ============================================================
-- QUERY 12: Calculate total outgoing amount for an account
-- Used by: Account summary / analytics
-- ============================================================
PROMPT
PROMPT === Q12: Total outgoing amount for account CW1000000001 ===
SELECT ba.AccountNumber,
       NVL(SUM(t.Amount), 0) AS TotalOutgoing
FROM BANK_ACCOUNT ba
LEFT JOIN TRANSACTIONS t ON t.SenderAccountId = ba.AccountId
WHERE ba.AccountNumber = 'CW1000000001'
GROUP BY ba.AccountNumber;

-- ============================================================
-- QUERY 13: Get the latest N transactions
-- Used by: Dashboard recent activity widget
-- ============================================================
PROMPT
PROMPT === Q13: Latest 5 transactions ===
SELECT * FROM (
    SELECT t.TransactionId,
           sa.AccountNumber AS SenderAccount,
           ra.AccountNumber AS ReceiverAccount,
           t.Amount,
           TO_CHAR(t.TransactionDate, 'YYYY-MM-DD HH24:MI:SS') AS TxnDate,
           t.Description
    FROM TRANSACTIONS t
    JOIN BANK_ACCOUNT sa ON t.SenderAccountId = sa.AccountId
    JOIN BANK_ACCOUNT ra ON t.ReceiverAccountId = ra.AccountId
    ORDER BY t.TransactionDate DESC
) WHERE ROWNUM <= 5;

-- ============================================================
-- QUERY 14: Verify Super Admin existence
-- Used by: Spring Boot startup initializer
-- ============================================================
PROMPT
PROMPT === Q14: Super Admin existence check ===
SELECT COUNT(*) AS SuperAdminCount
FROM USERS u
JOIN ROLE r ON u.RoleId = r.RoleId
WHERE r.RoleName = 'SUPER_ADMIN';

PROMPT
PROMPT === All sample queries executed successfully ===
