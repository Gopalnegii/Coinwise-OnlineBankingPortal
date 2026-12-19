# Coinwise Database - PostgreSQL

Coinwise backend (`dev` and `prod` profiles) now runs on **PostgreSQL** and automatically initializes the schema and demo seed data on startup using:
- `coinwise-backend/src/main/resources/schema-postgres.sql`
- `coinwise-backend/src/main/resources/data-postgres.sql`

## Option 1: Automatic Initialization (Recommended)
Just create an empty PostgreSQL database (on Render, Neon, Supabase, Railway, or local Postgres) and start `coinwise-backend` with `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`. Spring Boot will create all tables, sequences, indexes, and seed data automatically.

## Option 2: Manual Initialization via `psql`
If you want to initialize the database first before deploying the backend:
```bash
psql "<your-postgres-connection-string>" -f ../../coinwise-backend/src/main/resources/schema-postgres.sql
psql "<your-postgres-connection-string>" -f ../../coinwise-backend/src/main/resources/data-postgres.sql
```
