# Bank Account Management System - Event Sourcing & CQRS

A fully functional bank account management API built using **Event Sourcing** and **Command Query Responsibility Segregation (CQRS)** patterns. This system provides complete auditability, temporal queries, and scalable read/write models for financial operations.

## 🏗️ Architecture Overview

This project implements advanced architectural patterns common in modern distributed systems:

- **Event Sourcing**: All state changes are stored as immutable events, providing a complete audit trail
- **CQRS**: Separate models for commands (writes) and queries (reads)
- **Projections**: Optimized read models built from event streams
- **Snapshotting**: Periodic state snapshots for performance optimization
- **Event Store**: PostgreSQL-based event store with full event history

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- Git

### Setup and Run

1. Clone the repository:
```bash
git clone <repository-url>
cd bank-account-management-system
```

2. Copy the example environment file:
```bash
cp .env.example .env
```

3. Start the application:
```bash
docker-compose up --build
```

The API will be available at `http://localhost:8080`

### Health Check

```bash
curl http://localhost:8080/health
```

## 📋 API Endpoints

### Command Endpoints (Write Operations)

#### Create Account
```bash
POST /api/accounts
Content-Type: application/json

{
  "accountId": "acc-12345",
  "ownerName": "John Doe",
  "initialBalance": 1000.00,
  "currency": "USD"
}
```

#### Deposit Money
```bash
POST /api/accounts/{accountId}/deposit
Content-Type: application/json

{
  "amount": 500.00,
  "description": "Salary deposit",
  "transactionId": "txn-67890"
}
```

#### Withdraw Money
```bash
POST /api/accounts/{accountId}/withdraw
Content-Type: application/json

{
  "amount": 200.00,
  "description": "ATM withdrawal",
  "transactionId": "txn-67891"
}
```

#### Close Account
```bash
POST /api/accounts/{accountId}/close
Content-Type: application/json

{
  "reason": "Account no longer needed"
}
```

### Query Endpoints (Read Operations)

#### Get Account Summary
```bash
GET /api/accounts/{accountId}
```

Response:
```json
{
  "accountId": "acc-12345",
  "ownerName": "John Doe",
  "balance": 1300.00,
  "currency": "USD",
  "status": "OPEN"
}
```

#### Get Account Events (Event Stream)
```bash
GET /api/accounts/{accountId}/events
```

#### Get Balance at Specific Time (Time Travel)
```bash
GET /api/accounts/{accountId}/balance-at/{timestamp}
```

Example:
```bash
GET /api/accounts/acc-12345/balance-at/2026-02-11T10:30:00.000Z
```

#### Get Transaction History (Paginated)
```bash
GET /api/accounts/{accountId}/transactions?page=1&pageSize=10
```

### System Endpoints

#### Rebuild Projections
```bash
POST /api/projections/rebuild
```

#### Get Projection Status
```bash
GET /api/projections/status
```

Response:
```json
{
  "totalEventsInStore": 150,
  "projections": [
    {
      "name": "AccountSummaries",
      "lastProcessedEventNumberGlobal": 150,
      "lag": 0
    },
    {
      "name": "TransactionHistory",
      "lastProcessedEventNumberGlobal": 150,
      "lag": 0
    }
  ]
}
```

## 🗄️ Database Schema

### Events Table (Event Store)
Stores all domain events in an immutable log:
- `event_id`: Unique event identifier
- `aggregate_id`: Account ID
- `event_type`: Type of event (AccountCreated, MoneyDeposited, etc.)
- `event_data`: Event payload (JSONB)
- `event_number`: Sequential number per aggregate
- `timestamp`: When the event occurred

### Snapshots Table
Stores periodic snapshots of account state (every 50 events):
- `snapshot_id`: Unique snapshot identifier
- `aggregate_id`: Account ID
- `snapshot_data`: Complete account state (JSONB)
- `last_event_number`: Last event included in snapshot

### Account Summaries (Read Model)
Denormalized view for fast account lookups:
- `account_id`: Account identifier
- `owner_name`: Account owner
- `balance`: Current balance
- `currency`: Account currency
- `status`: OPEN or CLOSED

### Transaction History (Read Model)
Optimized view for transaction queries:
- `transaction_id`: Unique transaction identifier
- `account_id`: Account identifier
- `type`: DEPOSIT, WITHDRAWAL, or INITIAL
- `amount`: Transaction amount
- `description`: Transaction description
- `timestamp`: When transaction occurred

## 🔑 Key Features

### Event Sourcing
- **Complete Audit Trail**: Every state change is recorded as an immutable event
- **Time Travel**: Query account state at any point in history
- **Event Replay**: Rebuild state by replaying events from the event store
- **Temporal Queries**: Answer questions like "What was the balance on January 15th?"

### CQRS
- **Optimized Reads**: Query models are denormalized for fast retrieval
- **Scalable Writes**: Write model focused on business logic validation
- **Independent Scaling**: Read and write sides can be scaled separately
- **Eventual Consistency**: Projections are updated after events are persisted

### Snapshotting
- **Performance Optimization**: Automatic snapshots every 50 events
- **Fast State Reconstruction**: Load latest snapshot + subsequent events
- **Reduced Event Replay**: Significantly faster than replaying all events

### Idempotency
- **Duplicate Detection**: Transaction IDs prevent duplicate processing
- **Safe Retries**: Commands can be safely retried without side effects

## 🏛️ Domain Events

The system produces the following domain events:

1. **AccountCreated**: New account created with initial balance
2. **MoneyDeposited**: Funds added to account
3. **MoneyWithdrawn**: Funds removed from account
4. **AccountClosed**: Account closed (requires zero balance)

## 🔒 Business Rules

- Cannot withdraw more than current balance
- Cannot deposit to or withdraw from closed account
- Cannot close account with non-zero balance
- Transaction IDs must be unique (idempotency)
- Initial balance must be non-negative

## 🛠️ Technology Stack

- **Runtime**: Node.js 18 with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **Event Store**: Custom implementation on PostgreSQL
- **Containerization**: Docker & Docker Compose

## 📁 Project Structure

```
bank-account-management-system/
├── src/
│   ├── api/
│   │   └── routes.ts              # API route definitions
│   ├── application/
│   │   ├── CommandHandler.ts      # Command processing logic
│   │   └── QueryHandler.ts        # Query processing logic
│   ├── domain/
│   │   └── BankAccount.ts         # Domain aggregate
│   ├── infrastructure/
│   │   ├── EventStore.ts          # Event store implementation
│   │   ├── SnapshotRepository.ts  # Snapshot storage
│   │   ├── ProjectionRepository.ts # Read model storage
│   │   └── ProjectionUpdater.ts   # Projection builder
│   ├── database.ts                # Database connection
│   ├── types.ts                   # TypeScript type definitions
│   └── index.ts                   # Application entry point
├── seeds/
│   └── 01-init.sql               # Database schema initialization
├── docker-compose.yml            # Docker Compose configuration
├── Dockerfile                    # Application Docker image
├── package.json                  # Node.js dependencies
├── tsconfig.json                 # TypeScript configuration
├── .env.example                  # Environment variables template
├── submission.json               # Test data configuration
└── README.md                     # This file
```

## 🧪 Testing Examples

### Example 1: Create and Fund Account
```bash
# Create account
curl -X POST http://localhost:8080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "acc-test-001",
    "ownerName": "Alice Smith",
    "initialBalance": 500.00,
    "currency": "USD"
  }'

# Deposit funds
curl -X POST http://localhost:8080/api/accounts/acc-test-001/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 250.00,
    "description": "Bonus payment",
    "transactionId": "txn-001"
  }'

# Check balance
curl http://localhost:8080/api/accounts/acc-test-001
```

### Example 2: Time Travel Query
```bash
# Get balance at specific timestamp
curl "http://localhost:8080/api/accounts/acc-test-001/balance-at/2026-02-11T12:00:00.000Z"
```

### Example 3: View Event History
```bash
# See all events for an account
curl http://localhost:8080/api/accounts/acc-test-001/events
```

## 🔧 Development

### Local Development (without Docker)

1. Install dependencies:
```bash
npm install
```

2. Set up PostgreSQL database and update `.env`

3. Run the application:
```bash
npm run dev
```

### Building

```bash
npm run build
```

### Production

```bash
npm start
```

## 📊 Monitoring and Maintenance

### Check Projection Status
Monitor if projections are up-to-date:
```bash
curl http://localhost:8080/api/projections/status
```

### Rebuild Projections
If projections get out of sync or you fix a bug in projection logic:
```bash
curl -X POST http://localhost:8080/api/projections/rebuild
```

This will:
1. Clear all projection tables
2. Replay all events from the event store
3. Rebuild the read models from scratch

## 🔐 Security Considerations

For production use, consider:
- Authentication and authorization
- Rate limiting
- Input validation and sanitization
- Encrypted connections (TLS)
- Database connection pooling
- Event encryption at rest

## 📚 Further Reading

- [Event Sourcing Pattern](https://martinfowler.com/eaaDev/EventSourcing.html)
- [CQRS Pattern](https://martinfowler.com/bliki/CQRS.html)
- [Domain-Driven Design](https://www.domainlanguage.com/ddd/)

## 📝 License

MIT

## 👥 Author

Built as part of an advanced software architecture project demonstrating Event Sourcing and CQRS patterns.
