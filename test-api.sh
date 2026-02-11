#!/bin/bash

# Test Script for Bank Account Management System
# This script runs through common API scenarios

BASE_URL="http://localhost:8080"
ACCOUNT_ID="acc-test-$(date +%s)"
TXN_ID_PREFIX="txn-$(date +%s)"

echo "=== Bank Account Management System - API Test ==="
echo ""

echo "1. Health Check"
curl -s "${BASE_URL}/health" | jq .
echo ""
echo ""

echo "2. Create Account (ID: ${ACCOUNT_ID})"
curl -s -X POST "${BASE_URL}/api/accounts" \
  -H "Content-Type: application/json" \
  -d "{
    \"accountId\": \"${ACCOUNT_ID}\",
    \"ownerName\": \"Test User\",
    \"initialBalance\": 1000.00,
    \"currency\": \"USD\"
  }" | jq .
echo ""
sleep 1

echo "3. Get Account Summary"
curl -s "${BASE_URL}/api/accounts/${ACCOUNT_ID}" | jq .
echo ""
echo ""

echo "4. Deposit Money"
curl -s -X POST "${BASE_URL}/api/accounts/${ACCOUNT_ID}/deposit" \
  -H "Content-Type: application/json" \
  -d "{
    \"amount\": 500.00,
    \"description\": \"Test deposit\",
    \"transactionId\": \"${TXN_ID_PREFIX}-1\"
  }" | jq .
echo ""
sleep 1

echo "5. Get Account Summary (after deposit)"
curl -s "${BASE_URL}/api/accounts/${ACCOUNT_ID}" | jq .
echo ""
echo ""

echo "6. Withdraw Money"
curl -s -X POST "${BASE_URL}/api/accounts/${ACCOUNT_ID}/withdraw" \
  -H "Content-Type: application/json" \
  -d "{
    \"amount\": 300.00,
    \"description\": \"Test withdrawal\",
    \"transactionId\": \"${TXN_ID_PREFIX}-2\"
  }" | jq .
echo ""
sleep 1

echo "7. Get Transaction History"
curl -s "${BASE_URL}/api/accounts/${ACCOUNT_ID}/transactions?page=1&pageSize=10" | jq .
echo ""
echo ""

echo "8. Get Event Stream"
curl -s "${BASE_URL}/api/accounts/${ACCOUNT_ID}/events" | jq .
echo ""
echo ""

echo "9. Get Projection Status"
curl -s "${BASE_URL}/api/projections/status" | jq .
echo ""
echo ""

echo "=== Test Complete ==="
