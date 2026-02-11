@echo off
echo ========================================
echo Bank Account Management System
echo Starting Docker Services...
echo ========================================
echo.

cd /d "%~dp0"

echo Step 1: Starting Docker Compose...
docker-compose up --build -d

echo.
echo Waiting for services to be healthy (30 seconds)...
timeout /t 30 /nobreak >nul

echo.
echo Step 2: Checking health...
curl -s http://localhost:8080/health
echo.
echo.

echo Step 3: Creating test account...
curl -s -X POST http://localhost:8080/api/accounts -H "Content-Type: application/json" -d "{\"accountId\":\"acc-test-12345\",\"ownerName\":\"Jane Doe\",\"initialBalance\":1000,\"currency\":\"USD\"}"
echo.
timeout /t 2 /nobreak >nul

echo.
echo Step 4: Checking account balance...
curl -s http://localhost:8080/api/accounts/acc-test-12345
echo.
echo.

echo Step 5: Making a deposit...
curl -s -X POST http://localhost:8080/api/accounts/acc-test-12345/deposit -H "Content-Type: application/json" -d "{\"amount\":500,\"description\":\"Test deposit\",\"transactionId\":\"txn-001\"}"
echo.
timeout /t 2 /nobreak >nul

echo.
echo Step 6: Checking updated balance...
curl -s http://localhost:8080/api/accounts/acc-test-12345
echo.
echo.

echo Step 7: Making a withdrawal...
curl -s -X POST http://localhost:8080/api/accounts/acc-test-12345/withdraw -H "Content-Type: application/json" -d "{\"amount\":300,\"description\":\"Test withdrawal\",\"transactionId\":\"txn-002\"}"
echo.
timeout /t 2 /nobreak >nul

echo.
echo Step 8: Checking final balance...
curl -s http://localhost:8080/api/accounts/acc-test-12345
echo.
echo.

echo Step 9: Getting transaction history...
curl -s http://localhost:8080/api/accounts/acc-test-12345/transactions
echo.
echo.

echo Step 10: Getting event stream...
curl -s http://localhost:8080/api/accounts/acc-test-12345/events
echo.
echo.

echo ========================================
echo All tests completed!
echo ========================================
echo.
echo To view logs: docker-compose logs -f
echo To stop: docker-compose down
echo.
pause
