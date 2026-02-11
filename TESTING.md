# Testing Guide

This document provides comprehensive testing instructions for the Bank Account Management System.

## Quick Start

1. Start the system:
```bash
docker-compose up --build
```

2. Wait for the services to be healthy (approximately 30-60 seconds)

3. Run the test script:
   - Linux/Mac: `./test-api.sh`
   - Windows: `test-api.bat`

## Manual Testing Scenarios

### Scenario 1: Basic Account Lifecycle

#### Step 1: Create an account
```bash
curl -X POST http://localhost:8080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "acc-001",
    "ownerName": "Alice Johnson",
    "initialBalance": 5000.00,
    "currency": "USD"
  }'
```

Expected: `202 Accepted`

#### Step 2: Verify account was created
```bash
curl http://localhost:8080/api/accounts/acc-001
```

Expected: 
```json
{
  "accountId": "acc-001",
  "ownerName": "Alice Johnson",
  "balance": 5000.00,
  "currency": "USD",
  "status": "OPEN"
}
```

### Scenario 2: Transactions

#### Deposit
```bash
curl -X POST http://localhost:8080/api/accounts/acc-001/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1500.00,
    "description": "Salary deposit",
    "transactionId": "txn-dep-001"
  }'
```

Expected: `202 Accepted`

#### Withdraw
```bash
curl -X POST http://localhost:8080/api/accounts/acc-001/withdraw \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 2000.00,
    "description": "Rent payment",
    "transactionId": "txn-wdw-001"
  }'
```

Expected: `202 Accepted`

#### Check balance
```bash
curl http://localhost:8080/api/accounts/acc-001
```

Expected balance: `4500.00` (5000 + 1500 - 2000)

### Scenario 3: Business Rule Validation

#### Test: Insufficient funds
```bash
curl -X POST http://localhost:8080/api/accounts/acc-001/withdraw \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 10000.00,
    "description": "Large withdrawal",
    "transactionId": "txn-wdw-002"
  }'
```

Expected: `409 Conflict` with error message about insufficient funds

#### Test: Duplicate transaction ID (Idempotency)
```bash
# First attempt
curl -X POST http://localhost:8080/api/accounts/acc-001/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100.00,
    "description": "Test deposit",
    "transactionId": "txn-dup-001"
  }'

# Second attempt with same transaction ID
curl -X POST http://localhost:8080/api/accounts/acc-001/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100.00,
    "description": "Test deposit",
    "transactionId": "txn-dup-001"
  }'
```

Expected: First returns `202`, second returns `409 Conflict`

#### Test: Close account with balance
```bash
curl -X POST http://localhost:8080/api/accounts/acc-001/close \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "No longer needed"
  }'
```

Expected: `409 Conflict` (account has non-zero balance)

### Scenario 4: Event Sourcing Features

#### View event stream
```bash
curl http://localhost:8080/api/accounts/acc-001/events
```

Expected: Array of all events for the account in chronological order

#### Time travel query
```bash
# Get current timestamp
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")

# Make some transactions
curl -X POST http://localhost:8080/api/accounts/acc-001/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1000.00,
    "description": "Before timestamp",
    "transactionId": "txn-time-001"
  }'

# Wait a moment
sleep 2

# Record timestamp
MID_TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%S.000Z")

# Make another transaction
curl -X POST http://localhost:8080/api/accounts/acc-001/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 2000.00,
    "description": "After timestamp",
    "transactionId": "txn-time-002"
  }'

# Query balance at the middle timestamp (should not include second deposit)
curl "http://localhost:8080/api/accounts/acc-001/balance-at/${MID_TIMESTAMP}"
```

Expected: Balance should not include the second deposit

### Scenario 5: Transaction History Pagination

```bash
# Create account and make multiple transactions
curl -X POST http://localhost:8080/api/accounts/acc-002 \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "acc-002",
    "ownerName": "Bob Smith",
    "initialBalance": 10000.00,
    "currency": "USD"
  }'

# Make 15 transactions
for i in {1..15}; do
  curl -X POST http://localhost:8080/api/accounts/acc-002/deposit \
    -H "Content-Type: application/json" \
    -d "{
      \"amount\": ${i}00.00,
      \"description\": \"Transaction $i\",
      \"transactionId\": \"txn-page-00$i\"
    }"
  sleep 0.5
done

# Test pagination
curl "http://localhost:8080/api/accounts/acc-002/transactions?page=1&pageSize=5"
curl "http://localhost:8080/api/accounts/acc-002/transactions?page=2&pageSize=5"
```

Expected: First page has 5 items, second page has 5 items, totalPages should be 4 (16 total transactions including initial balance)

### Scenario 6: Snapshotting

```bash
# Create account
curl -X POST http://localhost:8080/api/accounts/acc-snap \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "acc-snap",
    "ownerName": "Snapshot Test",
    "initialBalance": 1000.00,
    "currency": "USD"
  }'

# Make 50 deposits to trigger snapshot creation
for i in {1..50}; do
  curl -X POST http://localhost:8080/api/accounts/acc-snap/deposit \
    -H "Content-Type: application/json" \
    -d "{
      \"amount\": 10.00,
      \"description\": \"Deposit $i\",
      \"transactionId\": \"txn-snap-$(printf '%03d' $i)\"
    }"
done

# Check the database to verify snapshot was created
# Connect to PostgreSQL and run:
# SELECT * FROM snapshots WHERE aggregate_id = 'acc-snap';
```

Expected: A snapshot should be created in the snapshots table after the 50th event

### Scenario 7: Projection Rebuild

```bash
# Create an account with transactions
curl -X POST http://localhost:8080/api/accounts/acc-rebuild \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "acc-rebuild",
    "ownerName": "Rebuild Test",
    "initialBalance": 5000.00,
    "currency": "USD"
  }'

# Make some transactions
curl -X POST http://localhost:8080/api/accounts/acc-rebuild/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1000.00,
    "description": "Test",
    "transactionId": "txn-rebuild-001"
  }'

# Verify account exists
curl http://localhost:8080/api/accounts/acc-rebuild

# Manually delete from projections (in database):
# DELETE FROM account_summaries WHERE account_id = 'acc-rebuild';
# DELETE FROM transaction_history WHERE account_id = 'acc-rebuild';

# Rebuild projections
curl -X POST http://localhost:8080/api/projections/rebuild

# Wait a few seconds for rebuild to complete
sleep 5

# Verify account is restored
curl http://localhost:8080/api/accounts/acc-rebuild
```

Expected: Account data should be restored from event store

### Scenario 8: Projection Status

```bash
curl http://localhost:8080/api/projections/status
```

Expected:
```json
{
  "totalEventsInStore": 100,
  "projections": [
    {
      "name": "AccountSummaries",
      "lastProcessedEventNumberGlobal": 100,
      "lag": 0
    },
    {
      "name": "TransactionHistory",
      "lastProcessedEventNumberGlobal": 100,
      "lag": 0
    }
  ]
}
```

### Scenario 9: Close Account (Happy Path)

```bash
# Create account
curl -X POST http://localhost:8080/api/accounts/acc-close \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "acc-close",
    "ownerName": "Close Test",
    "initialBalance": 1000.00,
    "currency": "USD"
  }'

# Withdraw all funds
curl -X POST http://localhost:8080/api/accounts/acc-close/withdraw \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 1000.00,
    "description": "Withdraw all",
    "transactionId": "txn-close-001"
  }'

# Verify balance is zero
curl http://localhost:8080/api/accounts/acc-close

# Close account
curl -X POST http://localhost:8080/api/accounts/acc-close/close \
  -H "Content-Type: application/json" \
  -d '{
    "reason": "Account no longer needed"
  }'

# Verify account is closed
curl http://localhost:8080/api/accounts/acc-close
```

Expected: Status should be "CLOSED"

#### Test: Cannot transact on closed account
```bash
curl -X POST http://localhost:8080/api/accounts/acc-close/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100.00,
    "description": "Should fail",
    "transactionId": "txn-close-002"
  }'
```

Expected: `409 Conflict` with error about closed account

## Database Inspection

To inspect the database directly:

```bash
docker exec -it bank-account-management-system-db-1 psql -U bankuser -d bank_db
```

Useful queries:
```sql
-- View all events
SELECT * FROM events ORDER BY timestamp;

-- View snapshots
SELECT aggregate_id, last_event_number FROM snapshots;

-- View account summaries
SELECT * FROM account_summaries;

-- View transaction history
SELECT * FROM transaction_history ORDER BY timestamp DESC;

-- View projection status
SELECT * FROM projection_status;
```

## Performance Testing

### Test: Many concurrent transactions
```bash
# This requires GNU parallel or similar tool
seq 1 100 | parallel -j 10 "curl -s -X POST http://localhost:8080/api/accounts/acc-001/deposit \
  -H 'Content-Type: application/json' \
  -d '{\"amount\": 1.00, \"description\": \"Parallel test\", \"transactionId\": \"txn-par-{}\"}' > /dev/null"
```

## Cleanup

To reset and start fresh:
```bash
docker-compose down -v
docker-compose up --build
```

This will remove all volumes and data, giving you a clean slate.
