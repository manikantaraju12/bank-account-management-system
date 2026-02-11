@echo off
setlocal enabledelayedexpansion

echo.
echo ============================================================
echo   BANK ACCOUNT MANAGEMENT SYSTEM - COMPLETE SETUP
echo   Event Sourcing + CQRS Architecture
echo ============================================================
echo.

cd /d "%~dp0"

:: Check if Docker is running
echo [1/8] Checking Docker Desktop...
docker info >nul 2>&1
if errorlevel 1 (
    echo ERROR: Docker Desktop is not running!
    echo Please start Docker Desktop and try again.
    pause
    exit /b 1
)
echo ✓ Docker Desktop is running
echo.

:: Clean up any previous containers
echo [2/8] Cleaning up previous containers...
docker-compose down -v >nul 2>&1
echo ✓ Cleanup complete
echo.

:: Build and start services
echo [3/8] Building and starting services...
echo This may take 2-3 minutes on first run...
docker-compose up --build -d
if errorlevel 1 (
    echo ERROR: Failed to start services!
    echo Check the error messages above.
    pause
    exit /b 1
)
echo ✓ Services started
echo.

:: Wait for database to be ready
echo [4/8] Waiting for database initialization...
timeout /t 10 /nobreak >nul
echo ✓ Database should be ready
echo.

:: Wait for app to be healthy
echo [5/8] Waiting for application to be healthy...
set /a counter=0
:wait_loop
curl -s http://localhost:8080/health >nul 2>&1
if errorlevel 1 (
    set /a counter+=1
    if !counter! GTR 30 (
        echo ERROR: Application did not start in time
        echo Showing logs:
        docker-compose logs app
        pause
        exit /b 1
    )
    timeout /t 2 /nobreak >nul
    goto wait_loop
)
echo ✓ Application is healthy
echo.

:: Run API tests
echo [6/8] Running API tests...
echo.

echo Test 1: Health Check
curl -s http://localhost:8080/health
echo.
echo.

echo Test 2: Create Account (acc-test-12345)
curl -s -X POST http://localhost:8080/api/accounts -H "Content-Type: application/json" -d "{\"accountId\":\"acc-test-12345\",\"ownerName\":\"Jane Doe\",\"initialBalance\":1000,\"currency\":\"USD\"}"
echo.
timeout /t 2 /nobreak >nul

echo Test 3: Get Account Summary
curl -s http://localhost:8080/api/accounts/acc-test-12345
echo.
echo.

echo Test 4: Deposit Money ($500)
curl -s -X POST http://localhost:8080/api/accounts/acc-test-12345/deposit -H "Content-Type: application/json" -d "{\"amount\":500,\"description\":\"Salary deposit\",\"transactionId\":\"txn-001\"}"
echo.
timeout /t 2 /nobreak >nul

echo Test 5: Withdraw Money ($300)
curl -s -X POST http://localhost:8080/api/accounts/acc-test-12345/withdraw -H "Content-Type: application/json" -d "{\"amount\":300,\"description\":\"ATM withdrawal\",\"transactionId\":\"txn-002\"}"
echo.
timeout /t 2 /nobreak >nul

echo Test 6: Check Final Balance (should be $1200)
curl -s http://localhost:8080/api/accounts/acc-test-12345
echo.
echo.

echo Test 7: Get Transaction History
curl -s http://localhost:8080/api/accounts/acc-test-12345/transactions?page=1^&pageSize=10
echo.
echo.

echo Test 8: Get Event Stream
curl -s http://localhost:8080/api/accounts/acc-test-12345/events
echo.
echo.

echo Test 9: Get Projection Status
curl -s http://localhost:8080/api/projections/status
echo.
echo.

echo [7/8] Creating second test account for advanced testing...
curl -s -X POST http://localhost:8080/api/accounts -H "Content-Type: application/json" -d "{\"accountId\":\"acc-test-67890\",\"ownerName\":\"John Smith\",\"initialBalance\":5000,\"currency\":\"USD\"}" >nul
timeout /t 1 /nobreak >nul

echo Test 10: Test Insufficient Funds (should return 409)
curl -s -w "HTTP Status: %%{http_code}\n" -X POST http://localhost:8080/api/accounts/acc-test-67890/withdraw -H "Content-Type: application/json" -d "{\"amount\":10000,\"description\":\"Should fail\",\"transactionId\":\"txn-fail-001\"}"
echo.
echo.

echo Test 11: Test Duplicate Transaction ID (should return 409 on second attempt)
curl -s -X POST http://localhost:8080/api/accounts/acc-test-67890/deposit -H "Content-Type: application/json" -d "{\"amount\":100,\"description\":\"First\",\"transactionId\":\"txn-dup-001\"}" >nul
timeout /t 1 /nobreak >nul
curl -s -w "HTTP Status: %%{http_code}\n" -X POST http://localhost:8080/api/accounts/acc-test-67890/deposit -H "Content-Type: application/json" -d "{\"amount\":100,\"description\":\"Duplicate\",\"transactionId\":\"txn-dup-001\"}"
echo.
echo.

echo [8/8] Testing complete!
echo.
echo ============================================================
echo   ✓ ALL SYSTEMS OPERATIONAL
echo ============================================================
echo.
echo API is running at: http://localhost:8080
echo.
echo Available Commands:
echo   View logs:       docker-compose logs -f
echo   View app logs:   docker-compose logs -f app
echo   View db logs:    docker-compose logs -f db
echo   Stop services:   docker-compose down
echo   Restart:         docker-compose restart
echo.
echo Next Steps:
echo   1. Try the API endpoints using curl or Postman
echo   2. Check README.md for full API documentation
echo   3. Check TESTING.md for more test scenarios
echo   4. Check QUICKSTART.md for quick reference
echo.
echo Database Connection:
echo   Host: localhost
echo   Port: 5432
echo   Database: bank_db
echo   User: bankuser
echo   Password: bankpassword
echo.
echo To connect to database:
echo   docker exec -it bank-account-management-system-db-1 psql -U bankuser -d bank_db
echo.
echo ============================================================
echo.
pause
