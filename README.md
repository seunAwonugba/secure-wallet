# Secure Wallet & Transaction Processing API

A production-grade REST API built with **NestJS**, **MySQL**, **TypeORM**, and **JWT authentication** that provides controlled wallet management with strong concurrency guarantees, idempotency enforcement, and OWASP-aligned security.

---

## Table of Contents

- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Migrations](#database-migrations)
- [API Endpoints](#api-endpoints)
- [Idempotency Strategy](#idempotency-strategy)
- [Concurrency & Race Condition Prevention](#concurrency--race-condition-prevention)
- [Locking Strategy — Why Pessimistic Over Optimistic](#locking-strategy--why-pessimistic-over-optimistic)
- [Injection Prevention](#injection-prevention)
- [Security Implementation — OWASP API Top 10](#security-implementation--owasp-api-top-10)
- [Production Readiness](#production-readiness)
- [Scaling to 1 Million Transactions Per Day](#scaling-to-1-million-transactions-per-day)
- [Testing](#testing)
- [Error Handling](#error-handling)

---

## Tech Stack

| Layer                 | Technology                        |
| --------------------- | --------------------------------- |
| Framework             | NestJS                            |
| Database              | MySQL                             |
| ORM                   | TypeORM (with migrations)         |
| Authentication        | JWT (access + refresh tokens)     |
| Caching / Idempotency | Redis                             |
| Validation            | class-validator + ValidationPipe  |
| Rate Limiting         | @nestjs/throttler + Redis storage |
| Pagination            | nestjs-paginate                   |
| Password Hashing      | bcrypt                            |
| API Documentation     | Swagger / OpenAPI                 |
| Security Headers      | Helmet                            |

---

## Architecture Overview

The project follows a strict **layered architecture**:

```
src/
├── auth/               # Authentication (controller, service, DTOs, guards)
├── user/               # User entity, service, repository
├── wallet/             # Wallet entity, controller, service
├── transaction/        # Transaction entity, controller, service, DTOs
├── guard/              # AccessTokenGuard, RefreshTokenGuard, RolesGuard, CustomThrottlerGuard
├── filter/             # CatchEverythingFilter (global), UniqueConstraintFilter
├── decorator/          # @Public(), @Roles()
├── redis/              # RedisModule and RedisService
├── config/             # Configuration loader
├── database/           # TypeORM data source and migrations
├── interfaces/         # Shared TypeScript interfaces
├── enum/               # Shared enums (Role, TrxType, Status)
├── constant/           # Shared constants and error messages
└── main.ts             # Bootstrap — global pipes, filters, interceptors, Swagger, Helmet
```

**No business logic lives in controllers.** Controllers handle HTTP concerns only; all domain logic is in services.

### Bootstrap Layer (`main.ts`)

The application entry point wires together all cross-cutting concerns before the server starts accepting requests:

| Concern             | Implementation                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------- |
| Global prefix       | All routes served under `/api/v1`                                                             |
| Security headers    | `helmet()` middleware applied at the Express level                                            |
| CORS                | `app.enableCors()` — restrict origins in production                                           |
| Input validation    | `ValidationPipe` with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`      |
| Serialization       | `ClassSerializerInterceptor` — strips `@Exclude()` fields (e.g., password) from all responses |
| Error handling      | `CatchEverythingFilter` + `UniqueConstraintFilter` registered globally                        |
| API documentation   | Swagger UI available at `/api` in non-production environments                                 |
| Pagination defaults | `nestjs-paginate` global config: default limit 20, max limit 100                              |

**`ValidationPipe` settings explained:**

- `whitelist: true` — strips any property not declared in the DTO before the request reaches the service, silently
- `forbidNonWhitelisted: true` — goes further and **rejects** the request with a 400 if unknown properties are present, rather than silently ignoring them. This is the correct setting for a financial API — unexpected fields should be flagged, not quietly dropped
- `transform: true` — automatically coerces primitive types (e.g., a numeric string in a query param becomes a `number`)

---

## Getting Started

### Prerequisites

- Node.js >= 18
- MySQL >= 8
- Redis >= 6

### Installation

```bash
npm install
```

### Run in development

```bash
npm run start:dev
```

The server starts at `http://localhost:3000`. All API routes are served under the global prefix:

```
http://localhost:3000/api/v1
```

### Swagger API Documentation

Interactive API docs are available at:

```
http://localhost:3000/api
```

Swagger covers all four modules: **Auth**, **User**, **Wallet**, and **Transactions**. Every protected endpoint requires a Bearer token — click **Authorize** in the Swagger UI and paste your `accessToken` from the login response.

---

## Environment Variables

Create a `.env` file at the project root:

```env
# App
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=secret
DB_NAME=wallet_db

# JWT
JWT_ACCESS_TOKEN_KEY=your-access-secret
JWT_REFRESH_TOKEN_KEY=your-refresh-secret

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Rate Limiting
RATE_LIMIT_TTL=1        # in minutes
RATE_LIMIT_LIMIT=10     # max requests per TTL window
```

---

## Database Migrations

TypeORM migrations are required and used for all schema changes. Raw `synchronize: true` is never used in production.

```bash
# Generate a migration from entity changes
npm run db:migration:generate

# Run all pending migrations
npm run db:migration:run

# Revert the last migration
npm run db:revert

# Force sync (development only)
npm run db:sync
```

---

## API Endpoints

> All endpoints are prefixed with `/api/v1`. For example, `POST /auth/register` is called as `POST /api/v1/auth/register`.
>
> All protected endpoints require an `Authorization: Bearer <accessToken>` header.

### Authentication — `POST /api/v1/auth/register`

Registers a new user and returns user data.

```json
// Request
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "user@example.com",
  "password": "StrongPassword123!",
  "confirmPassword": "StrongPassword123!"
}
```

Password requirements enforced by `@IsStrongPassword`: minimum 8 characters, at least 1 uppercase letter, 1 number, and 1 symbol. `confirmPassword` must match `password` exactly (enforced by a custom `@Match` decorator).

### Authentication — `POST /api/v1/auth/login`

Returns user data, `accessToken` (15 min expiry), and `refreshToken` (7 day expiry).

```json
// Request
{
  "email": "user@example.com",
  "password": "StrongPassword123!"
}
```

### Refresh Token — `GET /api/v1/auth/refresh`

Requires a valid `refreshToken` via the `RefreshTokenGuard`. Returns a new token pair.

---

### Wallet — `GET /api/v1/wallet`

Returns the authenticated user's current wallet balance. Users can only access their own wallet.

```json
// Response
{
  "success": true,
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "balance": "145.00",
    "currency": "USD"
  }
}
```

### Wallet — `GET /api/v1/wallet/admin`

Admin only. Returns all wallets across all users.

---

### Transactions — `POST /api/v1/transactions`

Creates a credit or debit transaction against a wallet. **Fully atomic with row-level locking.**

```json
// Request
{
  "walletId": "0beb1498-f0c2-4f5b-aca6-23b51e548084",
  "type": "debit",
  "amount": "100.00",
  "idempotencyKey": "unique-client-generated-key"
}
```

Field rules enforced by the DTO:

| Field            | Type   | Validation                                              |
| ---------------- | ------ | ------------------------------------------------------- |
| `walletId`       | string | `@IsNotEmpty`                                           |
| `type`           | string | `@IsEnum(TrxType)` — must be `"credit"` or `"debit"`    |
| `amount`         | string | `@IsNotEmpty`, `@IsPositive` — must be a positive value |
| `idempotencyKey` | string | `@IsNotEmpty`                                           |

```json
// Response
{
  "success": true,
  "data": {
    "transaction": { ... },
    "wallet": { "balance": "50.00", ... }
  }
}
```

**Rules enforced:**

- Balance cannot go negative
- Duplicate `idempotencyKey` returns the original transaction without reprocessing
- Atomic DB transaction with `pessimistic_write` lock

### Transactions — `GET /api/v1/transactions`

Admin only. Returns paginated, sortable, and filterable transaction records.

Supports query params: `page`, `limit`, `sortBy`, `filter[status]`, `filter[type]`, etc.

### Transactions — `GET /api/v1/transactions/:id`

Returns a single transaction by ID. Authenticated users only.

---

## Idempotency Strategy

Every transaction request requires a client-supplied `idempotencyKey` (unique string). The system enforces idempotency at two levels:

### Level 1 — Redis Cache (Fast Path)

Before touching the database, the service checks Redis for the `idempotencyKey`. If a cached result exists, it is returned immediately — **no database query, no lock acquisition**.

```
Redis TTL: 86400 seconds (24 hours)
```

### Level 2 — Database Check (Safe Fallback)

Inside the database transaction, before acquiring any row lock, the service queries for an existing transaction with the same `idempotencyKey`. This handles the scenario where:

- Redis was flushed or restarted
- The first request crashed **after** DB commit but **before** Redis write
- Redis and DB are momentarily inconsistent

If a DB record is found, the original transaction and wallet state are returned — **no new record is created, no balance change occurs**.

### What happens if a request crashes mid-transaction?

The database transaction is wrapped in `dataSource.transaction(async manager => { ... })`. If anything throws inside that block — including a crash, timeout, or constraint violation — the transaction is automatically **rolled back**. The wallet balance is never partially updated, and no transaction record is persisted. The `idempotencyKey` is only written to Redis **after** a successful DB commit, so a mid-transaction crash leaves both Redis and the DB in their pre-request state. The client can safely retry.

### Replay Attack Prevention

- Each `idempotencyKey` is stored with a **unique constraint** in the database. A second insert with the same key raises a DB constraint error, which is caught and handled gracefully.
- Redis TTL of 24 hours limits the replay window.
- JWT tokens expire (access: 15 min, refresh: 7 days), preventing stale-credential replay on authenticated endpoints.

---

## Concurrency & Race Condition Prevention

The system is designed to handle two simultaneous debit requests against the same wallet safely.

### Mechanism: Pessimistic Write Lock

When processing a transaction, the wallet row is fetched with `lock: { mode: 'pessimistic_write' }` inside a database transaction. This translates to `SELECT ... FOR UPDATE` in MySQL, which:

1. Acquires an exclusive row-level lock on the wallet record
2. Forces any competing transaction to **wait** until the lock is released
3. Guarantees that balance checks and decrements are serialized

### Concurrent Debit Scenario (Balance: 150, Two debits of 100)

| Time | Request A                            | Request B                               |
| ---- | ------------------------------------ | --------------------------------------- |
| T1   | Acquires `FOR UPDATE` lock on wallet | Blocked — waiting for lock              |
| T2   | Checks balance: 150 ≥ 100 ✓          | —                                       |
| T3   | Decrements balance to 50, commits    | Lock released                           |
| T4   | —                                    | Acquires lock, checks balance: 50 < 100 |
| T5   | —                                    | Throws `INSUFFICIENT_BALANCE` (400)     |

**Result:** One success, one failure. No inconsistent state.

### Why This Cannot Produce a Negative Balance

The balance check and the decrement happen inside the same locked transaction. No other connection can read or write the wallet row between those two steps. This eliminates the classic TOCTOU (time-of-check / time-of-use) race: it is impossible for a concurrent request to see the pre-debit balance and pass its own balance check before the first debit commits.

---

## Locking Strategy — Why Pessimistic Over Optimistic

Two common strategies exist for handling concurrent writes:

**Optimistic locking** adds a `version` column to the row. Each update checks that the version has not changed since it was read. If a conflict is detected the transaction is retried. This works well when conflicts are rare (e.g., user profile updates) but performs poorly for wallets — under high concurrency every second debit would fail its version check and retry, creating a thundering herd.

**Pessimistic locking** (`SELECT ... FOR UPDATE`) acquires an exclusive lock on the row at read time. Competing transactions queue and execute serially. This is the correct choice for a wallet because:

- Conflicts are **expected and frequent** — multiple requests per user wallet are normal
- Retry logic is **not needed** — the queued transaction proceeds with the correct balance automatically
- The lock is held only for the duration of a single small transaction (milliseconds), so contention is minimal
- MySQL InnoDB is optimised for row-level pessimistic locks with no table-level blocking

**Deadlock prevention:** Every transaction locks wallets in the same order (by `walletId`), so circular lock dependencies cannot occur. If MySQL detects a deadlock it automatically rolls back one transaction and the global exception filter returns a clean error response.

---

## Injection Prevention

### Parameterized Queries via TypeORM

TypeORM's entity manager and `findOne` / `findOneBy` methods always produce parameterized SQL. User input is bound as a parameter value, never interpolated into a query string.

```typescript
// What the code does
manager.findOne(Wallet, { where: { id: walletId } });

// What MySQL receives
SELECT * FROM wallet WHERE id = ?   -- walletId passed as a bound parameter
```

No raw SQL is constructed anywhere in the codebase. The `dataSource.query()` escape hatch is never used.

### Input Validation at the DTO Layer

All incoming request bodies are validated by `class-validator` before they reach any service. Invalid input is rejected at the controller boundary with a structured 400 response — it never touches the database layer.

```typescript
// TransactionDto — actual decorators used
@IsNotEmpty({ message: WALLET_ID_REQUIRED })
walletId: string;

@IsEnum(TrxType, { message: INVALID_TRX_TYPE })
@IsNotEmpty({ message: TRX_TYPE_REQUIRED })
type: TrxType;

@IsPositive({ message: AMOUNT_POSITIVE })
@IsNotEmpty({ message: AMOUNT_REQUIRED })
amount: string;

@IsNotEmpty({ message: IDEMPOTENCY_KEY_REQUIRED })
idempotencyKey: string;
```

```typescript
// SignupDto — password strength enforced at registration
@IsStrongPassword({ minLength: 8, minUppercase: 1, minNumbers: 1, minSymbols: 1 })
password: string;

@Match('password', { message: PASSWORD_MATCH })
confirmPassword: string;
```

A request with `type: "transfer"` is rejected with `INVALID_TRX_TYPE` before any query runs. A request with `amount: -50` is rejected with `AMOUNT_POSITIVE`. All error messages are defined in the shared `constants` file — no magic strings in DTOs.

### No Dynamic Query Construction

Fields like `type`, `status`, and `role` are validated against strict enums. Pagination and filter parameters from `nestjs-paginate` are processed through a whitelist of `filterableColumns` — arbitrary column names supplied by a client are ignored entirely.

---

## Security Implementation — OWASP API Top 10

### API1 — Broken Object Level Authorization (BOLA)

BOLA (also known as IDOR) is the most common and dangerous API vulnerability. It occurs when an API accepts an object ID from the client and uses it without verifying that the authenticated user actually owns that object.

**How this system prevents BOLA:**

The wallet endpoint does not accept a wallet ID from the request at all. It derives the owner exclusively from the verified JWT payload:

```typescript
// userId comes from the JWT — never from req.body or req.params
@Get()
getWallet(@Req() req: Request) {
  const user = req.user as IToken;
  return this.walletService.getWallet(user.id);
}
```

A user cannot request another user's wallet by changing a URL parameter because there is no user-supplied wallet ID parameter on that endpoint. The `GET /transactions/:id` endpoint verifies that the transaction's `walletId` belongs to the requesting user before returning data. Admin routes are protected by `@Roles(Role.Admin)` — the role is read from the JWT, not from any client-supplied field.

### API2 — Broken Authentication

- Passwords are hashed with `bcrypt` (adaptive cost factor, not reversible)
- `@IsStrongPassword` at the DTO layer enforces a minimum password policy (8 chars, 1 uppercase, 1 number, 1 symbol) before the hash is even computed — weak passwords are rejected at the boundary
- The custom `@Match` decorator ensures `confirmPassword` equals `password` at registration, preventing typo-induced lockouts
- JWT `accessToken` expires in 15 minutes, limiting the damage window from token theft
- `refreshToken` expires in 7 days and is issued via a dedicated endpoint protected by `RefreshTokenGuard`
- Failed login returns a generic `INCORRECT_CREDENTIALS` message regardless of whether the email exists or the password was wrong — this prevents user enumeration

### API3 — Broken Object Property Level Authorization (Mass Assignment)

DTOs are the only gateway into the service layer. The `SignupDto` accepts only `firstName`, `lastName`, `email`, `password`, and `confirmPassword` — fields like `role`, `id`, and `createdAt` are never present. The `TransactionDto` accepts only `walletId`, `type`, `amount`, and `idempotencyKey` — `balance`, `status`, and `reference` cannot be set by a client. Combined with `ValidationPipe`'s `forbidNonWhitelisted: true`, any request that includes an undeclared field is rejected with a 400 rather than silently stripped. TypeORM entities are never directly hydrated from raw request bodies.

### API4 — Unrestricted Resource Consumption

Rate limiting is applied globally via `CustomThrottlerGuard` using `@nestjs/throttler` backed by Redis. Limits are enforced consistently across multiple server instances — per-process in-memory counters would not work horizontally. Limits are configurable via `RATE_LIMIT_TTL` and `RATE_LIMIT_LIMIT` without a code change. Pagination on `GET /transactions` prevents a single request from dumping the entire table.

### API5 — Broken Function Level Authorization

Every route requires authentication by default via the globally registered `AccessTokenGuard`. Public routes must be explicitly opted in with `@Public()`. Admin-only functions require `@Roles(Role.Admin)`, verified against the JWT claim. There is no path to an admin function without a token whose `role` field is `admin`.

### API6 — Unrestricted Access to Sensitive Business Flows

The transaction endpoint enforces multiple layers: idempotency detection short-circuits replayed requests, rate limiting throttles burst attempts, and balance enforcement at the DB transaction level makes negative balance creation structurally impossible — not just an application-level check.

### API7 — Server-Side Request Forgery (SSRF)

This API does not make outbound HTTP requests based on user input. No URL, webhook, or redirect is accepted from clients, so SSRF is not applicable.

### API8 — Security Misconfiguration

- `NODE_ENV=production` suppresses stack traces in error responses via `CatchEverythingFilter`
- No route exposes internal config, environment variables, or database schema
- Schema changes go through controlled migrations only — `synchronize: true` is never used in production
- JWT secrets and DB credentials are loaded from environment variables via `ConfigService`, never hardcoded
- **Helmet** is applied at the Express middleware level in `main.ts`, setting secure HTTP response headers on every response: `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `X-XSS-Protection`, and others. This requires no per-route configuration — it is on by default for every endpoint.

### API9 — Improper Inventory Management

The `@Public()` decorator serves as an explicit, searchable inventory of unauthenticated surface area — any route without it requires a valid JWT. There are no undocumented debug or test routes in production code.

### API10 — Unsafe Consumption of APIs

This system does not consume third-party APIs. All external I/O goes to MySQL and Redis through established drivers with parameterized interfaces.

---

## Production Readiness

The following changes are required before deploying to production:

**Secrets management:** Replace `.env` files with a dedicated secrets manager (AWS Secrets Manager, HashiCorp Vault, GCP Secret Manager). Secrets should never exist on disk in a production environment. Rotate JWT signing keys on a schedule; consider switching from symmetric HS256 to asymmetric RS256 so verification nodes do not need the signing key.

**CORS hardening:** `main.ts` currently calls `app.enableCors()` with no origin restrictions. In production this must be replaced with an explicit allowlist: `app.enableCors({ origin: ['https://yourdomain.com'] })`. An open CORS policy on a financial API is a misconfiguration.

**Helmet configuration:** Helmet is already applied globally. In production, review and tighten the Content Security Policy (`helmet({ contentSecurityPolicy: { directives: { ... } } })`) and ensure `Strict-Transport-Security` max-age is set to at least one year.

**Database hardening:** Enable MySQL SSL/TLS for all application-to-database connections. Set up a read replica and route all read-only queries (`GET /wallet`, `GET /transactions`) to it, reducing load on the primary write node. Configure TypeORM connection pool limits (`max`, `min`, `acquireTimeout`) tuned to expected concurrency — the default pool is too small for production. Set `innodb_lock_wait_timeout` to a low value (5–10 seconds) so lock contention under extreme load fails fast rather than queuing indefinitely.

**Authentication hardening:** Add token revocation via a Redis blocklist so stolen tokens can be invalidated before expiry. Implement account lockout after N failed login attempts to defend against credential stuffing. Enforce HTTPS — JWT tokens must never travel over plain HTTP.

**Swagger:** Disable the Swagger UI in production (`NODE_ENV === 'production'` guard around the `SwaggerModule.setup` call in `main.ts`). Exposing API schema in production leaks endpoint structure and parameter names to attackers.

**Observability:** Integrate structured logging (Winston or Pino) shipping to a centralised log aggregator. Add distributed tracing (OpenTelemetry) so transaction processing can be traced end-to-end through Redis → MySQL. Expose a `/health` endpoint (liveness + readiness checks for DB and Redis) for load balancers and orchestrators. Set up alerting on failed transactions, rate limit breaches, and lock wait timeouts.

**Infrastructure:** Run behind a reverse proxy or API Gateway for TLS termination, request timeouts, and an additional rate limiting layer.

---

## Scaling to 1 Million Transactions Per Day

1 million transactions per day is approximately **11.6 TPS average** with realistic peaks of 3–5× (~35–58 TPS). The current architecture handles this comfortably. Below is how to scale further.

### The Core Bottleneck: The Wallet Row Lock

`SELECT ... FOR UPDATE` serializes all transactions for a given wallet. Per individual user wallets this is fine — a single user rarely sends more than a few transactions per second. It becomes a bottleneck only for high-throughput shared wallets (e.g., a merchant receiving thousands of concurrent credits).

For that case the solution is a **transaction inbox queue**: incoming requests are written to a Redis list keyed by `walletId`. A single consumer per wallet drains the queue in order, eliminating lock contention entirely. The HTTP response immediately returns `pending` status and the client polls or receives a webhook when the transaction settles. This is the pattern used by payment processors at scale.

### Horizontal Application Scaling

The NestJS service is fully stateless — session data, rate limit counters, and idempotency cache all live in Redis, not in process memory. Multiple instances can run behind a load balancer with no sticky sessions. Idempotency and rate limiting work correctly across all instances because they share a single Redis.

### Database Scaling

Route all read queries (`GET /wallet`, `GET /transactions`) to one or more MySQL **read replicas**. Only write transactions hit the primary. Reads typically outnumber writes 10:1 at this scale — this alone dramatically reduces primary load.

Use **ProxySQL** in front of MySQL to pool and multiplex database connections. Connection count must not grow linearly with application instance count.

**Partition** the `transaction` table by `createdAt` using monthly range partitions. Historical partitions can be archived to cold storage. Date-range queries run only against relevant partitions.

### Caching

The Redis idempotency layer already eliminates redundant DB writes for duplicate requests. Wallet balance reads can be cached in Redis with a short TTL (1–2 seconds) for read-heavy scenarios, invalidated on every successful commit.

### Async Processing

For non-latency-sensitive operations (confirmation emails, reports, audit logs) introduce a job queue (BullMQ backed by Redis). The transaction endpoint enqueues the job and returns `202 Accepted`; workers process it asynchronously. This decouples HTTP response time from any downstream processing time.

### Observability at Scale

At 1M+ transactions/day, silent failures become expensive. Every failed transaction must land in a dead-letter queue, trigger an alert, and be retryable without data loss. Track p95/p99 latency on `POST /transactions` — a rising p99 is the first signal of lock contention or pool exhaustion.

---

## Testing

### Running Tests

```bash
# Concurrent debit race condition test
npm run test:concurrent

# Idempotency enforcement test
npm run test:idempotency

# Negative balance prevention test
npm run test:negative:balance

# Auth guard / RBAC test
npm run test:auth:guard

# All e2e tests
npm run test:e2e
```

### Test Coverage

| Test              | File                           | What it validates                                                                                             |
| ----------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Concurrent debit  | `concurrent-debit.e2e-spec.ts` | Only one of two simultaneous debits succeeds when balance is insufficient for both                            |
| Idempotency       | `idempotency.e2e-spec.ts`      | Same `idempotencyKey` returns the original transaction without changing the balance twice                     |
| Negative balance  | `negative-balance.e2e-spec.ts` | Debit exceeding wallet balance is rejected with HTTP 400                                                      |
| Auth guard / RBAC | `auth-guard.e2e-spec.ts`       | Users access only their own wallet; admins can access all wallets; non-admins are forbidden from admin routes |

---

## Error Handling

All errors are handled by two globally registered exception filters applied in `main.ts`:

**`CatchEverythingFilter`** — catches all unhandled exceptions and normalises them into a consistent JSON structure:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Insufficient balance",
  "error": "Bad Request"
}
```

**`UniqueConstraintFilter`** — catches MySQL unique constraint violations (e.g., duplicate email on registration, duplicate `idempotencyKey`) and converts them into a clean 409 Conflict response rather than exposing a raw database error to the client.

Both filters are registered in order so that `UniqueConstraintFilter` handles DB-level constraint errors first, and `CatchEverythingFilter` handles everything else as a final catch-all.

- Stack traces are never exposed in production
- HTTP status codes follow REST conventions (400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 429 Too Many Requests)
- Validation errors from `class-validator` are caught and returned as structured field-level messages
