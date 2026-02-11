@echo off
setlocal enabledelayedexpansion

REM Test Script for Bank Account Management System
set BASE_URL=http://localhost:8080
set ACCOUNT_ID=acc-test-12345
set TXN_ID=txn-test

echo === Bank Account Management System - API Test ===
echo.

echo 1. Health Check
curl -s "%BASE_URL%/health"
echo.
echo.

echo 2. Create Account
curl -s -X POST "%BASE_URL%/api/accounts" ^
  -H "Content-Type: application/json" ^
  -d "{\"accountId\": \"%ACCOUNT_ID%\", \"ownerName\": \"Test User\", \"initialBalance\": 1000.00, \"currency\": \"USD\"}"
echo.
timeout /t 2 >nul

echo 3. Get Account Summary
curl -s "%BASE_URL%/api/accounts/%ACCOUNT_ID%"
echo.
echo.

echo 4. Deposit Money
curl -s -X POST "%BASE_URL%/api/accounts/%ACCOUNT_ID%/deposit" ^
  -H "Content-Type: application/json" ^
  -d "{\"amount\": 500.00, \"description\": \"Test deposit\", \"transactionId\": \"%TXN_ID%-1\"}"
echo.
timeout /t 2 >nul

echo 5. Get Account Summary (after deposit)
curl -s "%BASE_URL%/api/accounts/%ACCOUNT_ID%"
echo.
echo.

echo 6. Withdraw Money
curl -s -X POST "%BASE_URL%/api/accounts/%ACCOUNT_ID%/withdraw" ^
  -H "Content-Type: application/json" ^
  -d "{\"amount\": 300.00, \"description\": \"Test withdrawal\", \"transactionId\": \"%TXN_ID%-2\"}"
echo.
timeout /t 2 >nul

echo 7. Get Transaction History
curl -s "%BASE_URL%/api/accounts/%ACCOUNT_ID%/transactions?page=1&pageSize=10"
echo.
echo.

echo 8. Get Event Stream
curl -s "%BASE_URL%/api/accounts/%ACCOUNT_ID%/events"
echo.
echo.

echo 9. Get Projection Status
curl -s "%BASE_URL%/api/projections/status"
echo.
echo.

echo === Test Complete ===
pause
