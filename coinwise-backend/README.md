# Coinwise – Online Banking Portal Backend

Coinwise is a production-minded, secure, relational online banking backend developed with **Java**, **Spring Boot 3**, and **Oracle Database 11g**. It follows Clean Architecture principles, enforces strict role-based access control (RBAC), and leverages JWT authentication with BCrypt password hashing.

---

## 1. Architecture & Technology Stack

- **Language:** Java 21+ / JDK 25
- **Framework:** Spring Boot 3.3.5
- **ORM / Persistence:** Spring Data JPA / Hibernate 6.5.3 (with custom `Oracle11gDialect` for native Oracle 11g ROWNUM / Window Function pagination)
- **Database:** Oracle Database 11g Express Edition (XE)
- **Security:** Spring Security 6 + JSON Web Tokens (JJWT 0.12.6) + BCrypt (cost factor 10)
- **Validation:** Jakarta Bean Validation (Hibernate Validator)
- **API Documentation:** OpenAPI 3.0 / Swagger UI via `springdoc-openapi` 2.6.0
- **Testing:** JUnit 5 + Mockito

### Project Structure (Clean Architecture)

```text
com.coinwise/
├── domain/
│   ├── entities/           # Core domain entity representations
│   ├── enums/              # RoleType, UserStatus, AccountStatus
│   └── exceptions/         # CoinwiseException, InsufficientBalanceException, etc.
├── application/
│   ├── dto/
│   │   ├── request/        # LoginRequest, CreateCustomerRequest, TransferRequest, etc.
│   │   └── response/       # ApiResponse<T>, PageResponse<T>, AuthResponse, etc.
│   └── services/           # AuthService, CustomerService, BankAccountService, TransferService, TransactionService
├── infrastructure/
│   ├── config/             # Oracle11gDialect, CorsConfig, OpenApiConfig, DotenvConfig
│   ├── persistence/
│   │   ├── entities/       # JPA Entities mapped to Oracle 11g schema
│   │   └── repositories/   # Spring Data JPA Repositories
│   ├── security/           # JwtUtil, JwtAuthenticationFilter, SecurityConfig, UserPrincipal
│   └── seeder/             # DatabaseSeeder (Super Admin bootstrap & role initialization)
├── presentation/
│   ├── advice/             # GlobalExceptionHandler (@RestControllerAdvice)
│   └── controllers/        # AuthController, CustomerController, BankAccountController, TransferController, TransactionController
└── CoinwiseApplication.java
```

---

## 2. Prerequisites & Database Setup

1. **Oracle Database 11g XE** running on `localhost:1521:XE`
2. **Schema User:** `COINWISE` (Password: `Coinwise123`)
3. The database tables, sequences, triggers, and seed data are managed via the SQL scripts located in `w:\Java\Coinwise\database\`:
   - `01_create_tables.sql`
   - `02_create_sequences.sql`
   - `03_create_triggers.sql`
   - `04_create_indexes.sql`
   - `05_insert_seed_data.sql`
   - `06_constraints_validation.sql`

*Note: Hibernate schema generation is locked to `spring.jpa.hibernate.ddl-auto=validate` to preserve the Oracle schema as the single source of truth.*

---

## 3. Configuration (`.env`)

Configuration is managed via `coinwise-backend/.env` (parsed automatically at startup by `DotenvConfig`):

```env
SPRING_PROFILES_ACTIVE=dev
SERVER_PORT=8080

# Database Configuration (Oracle 11g)
DB_URL=jdbc:oracle:thin:@localhost:1521:XE
DB_USERNAME=COINWISE
DB_PASSWORD=Coinwise123

# JWT Configuration (Minimum 256-bit secret)
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970
JWT_EXPIRATION=86400000

# One-time Super Admin Bootstrap Configuration (Optional once seeded)
SUPERADMIN_USERNAME=superadmin
SUPERADMIN_EMAIL=admin@coinwise.com
SUPERADMIN_PASSWORD=Admin@Secure123
SUPERADMIN_FULLNAME=System Administrator
```

---

## 4. How to Build, Test, and Run

### Run Unit Tests
```bash
cd coinwise-backend
mvn test -o
```
*(All 32 unit tests pass across AuthService, CustomerService, BankAccountService, TransferService, TransactionService, and JwtUtil)*

### Build JAR
```bash
mvn clean package -DskipTests -o
```

### Start the Application
```bash
mvn spring-boot:run -o
```
Once started, the application is accessible at:
- **Base URL:** `http://localhost:8080`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON Spec:** `http://localhost:8080/v3/api-docs`

---

## 5. API Reference

All responses conform to a unified wrapper:
```json
{
  "success": true,
  "message": "Operation successful description",
  "data": { ... },
  "errors": null,
  "timestamp": "2026-11-20T00:00:00.000"
}
```

### 5.1 Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Authenticates username/email & password; returns JWT token and user info |

### 5.2 Customer Management (`/api/customers`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/customers` | `BANK_OFFICER`, `SUPER_ADMIN` | Creates new user credentials and customer profile |
| `GET` | `/api/customers` | `BANK_OFFICER`, `SUPER_ADMIN` | Lists all customers (paginated) |
| `GET` | `/api/customers/{id}` | `BANK_OFFICER`, `SUPER_ADMIN` | Retrieves customer profile by Customer ID |
| `GET` | `/api/customers/me` | `CUSTOMER` | Returns logged-in customer's own profile and account summary |
| `PUT` | `/api/customers/me` | `CUSTOMER` | Updates logged-in customer's phone and address |
| `PUT` | `/api/customers/{id}` | `BANK_OFFICER`, `SUPER_ADMIN` | Updates customer profile by ID |

### 5.3 Bank Account Management (`/api/accounts`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/accounts` | `BANK_OFFICER`, `SUPER_ADMIN` | Creates a bank account with initial deposit (one account per customer) |
| `GET` | `/api/accounts/me` | `CUSTOMER` | Retrieves logged-in customer's bank account details |
| `GET` | `/api/accounts/me/balance` | `CUSTOMER` | Retrieves logged-in customer's account balance |
| `GET` | `/api/accounts/{id}` | `BANK_OFFICER`, `SUPER_ADMIN` | Retrieves account details by Account ID |
| `GET` | `/api/accounts/{id}/balance`| Enforced Ownership | Balance inquiry (Customer can only check their own account; Officers/Admins can check any) |

### 5.4 Fund Transfers (`/api/transfers`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/transfers` | `CUSTOMER` | Executes atomic fund transfer from logged-in customer to receiver account |

**Transfer Safety Guarantees:**
- Sender account is resolved securely from JWT token (cannot be forged)
- Self-transfers rejected (`SameAccountException`)
- Sender balance validation (`InsufficientBalanceException`)
- Account status validation (`InactiveAccountException`)
- Deadlock-free pessimistic locking ordering (`PESSIMISTIC_WRITE` sorted by account IDs)
- All database state transitions (debit sender, credit receiver, record transaction) occur in a single `@Transactional` boundary

### 5.5 Transaction History (`/api/transactions`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/transactions/me` | `CUSTOMER` | Paginated transaction history for the authenticated customer (with `DEBIT` / `CREDIT` tags) |
| `GET` | `/api/transactions/me/{id}`| `CUSTOMER` | Transaction receipt details (enforces ownership) |
| `GET` | `/api/transactions` | `BANK_OFFICER`, `SUPER_ADMIN` | Paginated audit history of all portal transactions |
| `GET` | `/api/transactions/{id}` | `BANK_OFFICER`, `SUPER_ADMIN` | Single transaction detail by Transaction ID |

---

## 6. Seed Accounts & Credentials

| Role | Username | Password | Purpose / Notes |
|---|---|---|---|
| `SUPER_ADMIN` | `superadmin` | `Admin@Secure123` | System administrator provisioned via backend bootstrap |
| `BANK_OFFICER` | `officer1` | `Officer@123` | Bank officer managing customer onboarding & account creation |
| `CUSTOMER` | `john.doe` | `Customer@123` | Primary customer account (`CW1000000001`) |
| `CUSTOMER` | `jane.smith` | `Customer@123` | Customer account (`CW1000000002`) |
| `CUSTOMER` | `mike.wilson` | `Customer@123` | Customer account (`CW1000000003`) |
