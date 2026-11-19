# Coinwise Database - Oracle 11g

Complete database implementation for the **Coinwise Online Banking Portal**.

## Prerequisites

- Oracle Database 11g (XE or higher) installed and running
- SQL*Plus available
- SYSTEM or DBA user credentials

## Quick Start

### Step 1: Create the COINWISE Schema User

Connect as SYSTEM and create a dedicated schema user:

```sql
sqlplus SYSTEM/"Kakol@12"

-- Create the COINWISE user
CREATE USER COINWISE IDENTIFIED BY Coinwise123
    DEFAULT TABLESPACE USERS
    TEMPORARY TABLESPACE TEMP
    QUOTA UNLIMITED ON USERS;

-- Grant necessary privileges
GRANT CONNECT, RESOURCE TO COINWISE;
GRANT CREATE VIEW TO COINWISE;
GRANT CREATE SEQUENCE TO COINWISE;
GRANT CREATE TRIGGER TO COINWISE;

EXIT;
```

### Step 2: Execute Scripts in Order

Connect as the COINWISE user and run scripts sequentially:

```bash
cd database

sqlplus COINWISE/Coinwise123 @01_create_tables.sql
sqlplus COINWISE/Coinwise123 @02_create_sequences.sql
sqlplus COINWISE/Coinwise123 @03_create_triggers.sql
sqlplus COINWISE/Coinwise123 @04_create_indexes.sql
sqlplus COINWISE/Coinwise123 @05_insert_seed_data.sql
sqlplus COINWISE/Coinwise123 @06_constraints_validation.sql
sqlplus COINWISE/Coinwise123 @07_sample_queries.sql
```

## Script Descriptions

| Script | Purpose |
|---|---|
| `01_create_tables.sql` | Creates all 5 tables with PK, FK, UNIQUE, CHECK, and NOT NULL constraints |
| `02_create_sequences.sql` | Creates sequences for auto-incrementing primary keys |
| `03_create_triggers.sql` | Creates BEFORE INSERT triggers to populate IDs from sequences |
| `04_create_indexes.sql` | Creates performance indexes on FK and search columns |
| `05_insert_seed_data.sql` | Inserts seed data: 3 roles, 1 officer, 3 customers, 3 accounts, 4 transactions |
| `06_constraints_validation.sql` | Validates all constraints with positive and negative test cases |
| `07_sample_queries.sql` | 14 working SQL queries for common application operations |

## Entity-Relationship Summary

```
ROLE (1) ──────< (M) USERS (1) ──── (0..1) CUSTOMER (1) ──── (1) BANK_ACCOUNT
                                                                       |
                                                               (1) ────┤──── (1)
                                                                       |
                                                                  TRANSACTIONS
                                                            (SenderAccountId FK)
                                                           (ReceiverAccountId FK)
```

## Schema Objects Created

- **Tables:** ROLE, USERS, CUSTOMER, BANK_ACCOUNT, TRANSACTIONS
- **Sequences:** ROLE_SEQ, USERS_SEQ, CUSTOMER_SEQ, BANK_ACCOUNT_SEQ, TRANSACTION_SEQ
- **Triggers:** TRG_ROLE_BI, TRG_USERS_BI, TRG_CUSTOMER_BI, TRG_BANK_ACCOUNT_BI, TRG_TRANSACTION_BI
- **Indexes:** IDX_USERS_ROLE_ID, IDX_CUSTOMER_FULLNAME, IDX_CUSTOMER_PHONE, IDX_TXN_SENDER_ACCOUNT, IDX_TXN_RECEIVER_ACCOUNT, IDX_TXN_DATE

## Seed Data Credentials

| User | Username | Password | Role |
|---|---|---|---|
| Super Admin | *(provisioned by backend)* | *(env variable)* | SUPER_ADMIN |
| Bank Officer | officer1 | Officer@123 | BANK_OFFICER |
| Customer 1 | john.doe | Customer@123 | CUSTOMER |
| Customer 2 | jane.smith | Customer@123 | CUSTOMER |
| Customer 3 | mike.wilson | Customer@123 | CUSTOMER |

> **Note:** Passwords are stored as BCrypt hashes. The plaintext passwords listed above are for development/testing only.

## Spring Boot Configuration

### application.properties

```properties
spring.datasource.url=jdbc:oracle:thin:@localhost:1521:XE
spring.datasource.username=COINWISE
spring.datasource.password=Coinwise123
spring.datasource.driver-class-name=oracle.jdbc.OracleDriver
spring.jpa.database-platform=org.hibernate.dialect.Oracle10gDialect
spring.jpa.hibernate.ddl-auto=validate
```

### JPA Entity Table Name Mapping

Since the TRANSACTION entity maps to the TRANSACTIONS table:

```java
@Entity
@Table(name = "TRANSACTIONS")
public class Transaction { ... }
```

## Cleanup

To drop all objects and remove the schema:

```sql
sqlplus SYSTEM/"Kakol@12"
DROP USER COINWISE CASCADE;
EXIT;
```
