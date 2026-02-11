# Quick Start Guide

Get the Bank Account Management System running in 3 simple steps:

## Step 1: Start the System

```bash
docker-compose up --build
```

Wait for the output to show:
```
app_1  | Server is running on port 8080
app_1  | Health check: http://localhost:8080/health
db_1   | database system is ready to accept connections
```

## Step 2: Verify It's Running

```bash
curl http://localhost:8080/health
```

Expected response:
```json
{"status":"healthy"}
```

## Step 3: Test the API

### Create an Account
```bash
curl -X POST http://localhost:8080/api/accounts \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "acc-test-12345",
    "ownerName": "Jane Doe",
    "initialBalance": 1000.00,
    "currency": "USD"
  }'
```

### Check the Balance
```bash
curl http://localhost:8080/api/accounts/acc-test-12345
```

### Make a Deposit
```bash
curl -X POST http://localhost:8080/api/accounts/acc-test-12345/deposit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500.00,
    "description": "Salary deposit",
    "transactionId": "txn-001"
  }'
```

### Check Balance Again
```bash
curl http://localhost:8080/api/accounts/acc-test-12345
```

You should see the balance is now 1500.00!

## Next Steps

- See [README.md](README.md) for complete API documentation
- See [TESTING.md](TESTING.md) for comprehensive testing scenarios
- Run `./test-api.sh` (Linux/Mac) or `test-api.bat` (Windows) for automated testing

## Troubleshooting

**Services not starting?**
- Ensure ports 8080 and 5432 are available
- Check Docker logs: `docker-compose logs`

**Database connection errors?**
- Wait 30 seconds for PostgreSQL to fully initialize
- Check `.env` file matches `.env.example`

**API returning 500 errors?**
- Check application logs: `docker-compose logs app`
- Verify database schema was created: `docker-compose logs db`

## Stop the System

```bash
docker-compose down
```

To remove all data and start fresh:
```bash
docker-compose down -v
```
