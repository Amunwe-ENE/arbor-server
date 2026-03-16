#!/bin/bash
# Arbor E2E Test Script
# Prerequisites: arbor-server running on localhost:3100
# Usage: bash test-e2e.sh
set -e

BASE_URL="${AUTHZ_URL:-http://localhost:3100}"
API_KEY="${ADMIN_API_KEY:-test-admin-key}"
PASS=0
FAIL=0

green()  { echo -e "\033[32m✓ $1\033[0m"; }
red()    { echo -e "\033[31m✗ $1\033[0m"; }
header() { echo -e "\n\033[1;34m── $1 ──\033[0m"; }

assert_status() {
  local desc="$1" expected="$2" actual="$3"
  if [ "$expected" = "$actual" ]; then
    green "$desc (HTTP $actual)"
    PASS=$((PASS+1))
  else
    red "$desc — expected $expected, got $actual"
    FAIL=$((FAIL+1))
  fi
}

assert_json() {
  local desc="$1" field="$2" expected="$3" body="$4"
  local actual
  actual=$(echo "$body" | node -e "process.stdin.resume();let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{try{console.log(JSON.parse(d)$(echo $field))}catch(e){console.log('PARSE_ERROR')}})")
  if [ "$expected" = "$actual" ]; then
    green "$desc ($field = $actual)"
    PASS=$((PASS+1))
  else
    red "$desc — expected $field=$expected, got $actual"
    FAIL=$((FAIL+1))
  fi
}

# ──────────────────────────────────────────
header "1. Health Check"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/health")
assert_status "GET /health" "200" "$STATUS"

# ──────────────────────────────────────────
header "2. JWKS Endpoint"
JWKS_BODY=$(curl -s "$BASE_URL/.well-known/jwks.json")
STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/.well-known/jwks.json")
assert_status "GET /.well-known/jwks.json" "200" "$STATUS"
assert_json "JWKS has keys array" ".keys.length" "1" "$JWKS_BODY"

# ──────────────────────────────────────────
header "3. Schema CRUD"
# Set a Cedar schema
SCHEMA_BODY=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL/schema" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "schemaText": "{\"\":{\"entityTypes\":{\"Customer\":{\"shape\":{\"type\":\"Record\",\"attributes\":{\"verified\":{\"type\":\"Boolean\"},\"dailyLimit\":{\"type\":\"Long\"}}}},\"CustomerGroup\":{},\"StaffMember\":{\"shape\":{\"type\":\"Record\",\"attributes\":{\"department\":{\"type\":\"String\"}}}},\"StaffRole\":{},\"Payment\":{\"shape\":{\"type\":\"Record\",\"attributes\":{\"amount\":{\"type\":\"Long\"},\"status\":{\"type\":\"String\"}}}}},\"actions\":{\"createPayment\":{\"appliesTo\":{\"principalTypes\":[\"Customer\",\"StaffMember\"],\"resourceTypes\":[\"Payment\"]}},\"viewPayment\":{\"appliesTo\":{\"principalTypes\":[\"Customer\",\"StaffMember\"],\"resourceTypes\":[\"Payment\"]}},\"refundPayment\":{\"appliesTo\":{\"principalTypes\":[\"StaffMember\"],\"resourceTypes\":[\"Payment\"]}}}}}",
    "updatedBy": "e2e-test"
  }')
STATUS=$(echo "$SCHEMA_BODY" | tail -1)
assert_status "PUT /schema" "200" "$STATUS"

# ──────────────────────────────────────────
header "4. Policy CRUD"

# Create a policy
CREATE_RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/policies" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "name": "Customers can view payments",
    "policyText": "permit(principal is Customer, action == Action::\"viewPayment\", resource is Payment);",
    "tags": ["customer", "payments"],
    "createdBy": "e2e-test"
  }')
STATUS=$(echo "$CREATE_RESP" | tail -1)
BODY=$(echo "$CREATE_RESP" | sed '$d')
assert_status "POST /policies (create)" "201" "$STATUS"

POLICY_ID=$(echo "$BODY" | node -e "process.stdin.resume();let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).id))")
echo "  Policy ID: $POLICY_ID"

# Create a second policy for staff
CREATE_RESP2=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/policies" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "name": "Staff can do everything",
    "policyText": "permit(principal is StaffMember, action, resource);",
    "tags": ["staff"],
    "createdBy": "e2e-test"
  }')
STATUS2=$(echo "$CREATE_RESP2" | tail -1)
assert_status "POST /policies (create staff policy)" "201" "$STATUS2"

# List policies
LIST_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/policies" -H "x-api-key: $API_KEY")
assert_status "GET /policies" "200" "$LIST_STATUS"

# Get single policy
GET_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/policies/$POLICY_ID" -H "x-api-key: $API_KEY")
assert_status "GET /policies/:id" "200" "$GET_STATUS"

# ──────────────────────────────────────────
header "5. Authorization — Allow"
AUTHZ_RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/authorize" \
  -H "Content-Type: application/json" \
  -d '{
    "principal": "Customer::\"alice\"",
    "action": "Action::\"viewPayment\"",
    "resource": "Payment::\"pay-123\"",
    "context": {},
    "entities": [
      {"uid": {"type": "Customer", "id": "alice"}, "attrs": {"verified": true, "dailyLimit": 1000}, "parents": []},
      {"uid": {"type": "Payment", "id": "pay-123"}, "attrs": {"amount": 500, "status": "pending"}, "parents": []}
    ]
  }')
AUTHZ_STATUS=$(echo "$AUTHZ_RESP" | tail -1)
AUTHZ_BODY=$(echo "$AUTHZ_RESP" | sed '$d')
assert_status "POST /authorize (allow)" "201" "$AUTHZ_STATUS"
assert_json "Decision is Allow" ".decision" "Allow" "$AUTHZ_BODY"

# Extract token for later attack tests
TOKEN=$(echo "$AUTHZ_BODY" | node -e "process.stdin.resume();let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).token))")
echo "  Token: ${TOKEN:0:40}..."

# ──────────────────────────────────────────
header "6. Authorization — Deny"
DENY_RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/authorize" \
  -H "Content-Type: application/json" \
  -d '{
    "principal": "Customer::\"alice\"",
    "action": "Action::\"refundPayment\"",
    "resource": "Payment::\"pay-123\"",
    "context": {},
    "entities": [
      {"uid": {"type": "Customer", "id": "alice"}, "attrs": {"verified": true, "dailyLimit": 1000}, "parents": []},
      {"uid": {"type": "Payment", "id": "pay-123"}, "attrs": {"amount": 500, "status": "pending"}, "parents": []}
    ]
  }')
DENY_STATUS=$(echo "$DENY_RESP" | tail -1)
DENY_BODY=$(echo "$DENY_RESP" | sed '$d')
assert_status "POST /authorize (deny)" "201" "$DENY_STATUS"
assert_json "Decision is Deny" ".decision" "Deny" "$DENY_BODY"

# ──────────────────────────────────────────
header "7. Test Bench (dry-run)"
TEST_RESP=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/test-authz" \
  -H "Content-Type: application/json" \
  -d '{
    "principal": "Customer::\"alice\"",
    "action": "Action::\"viewPayment\"",
    "resource": "Payment::\"pay-123\"",
    "context": {},
    "entities": [
      {"uid": {"type": "Customer", "id": "alice"}, "attrs": {"verified": true, "dailyLimit": 1000}, "parents": []},
      {"uid": {"type": "Payment", "id": "pay-123"}, "attrs": {"amount": 500, "status": "pending"}, "parents": []}
    ]
  }')
TEST_STATUS=$(echo "$TEST_RESP" | tail -1)
TEST_BODY=$(echo "$TEST_RESP" | sed '$d')
assert_status "POST /test-authz" "201" "$TEST_STATUS"
assert_json "Test decision is Allow" ".decision" "Allow" "$TEST_BODY"

# ──────────────────────────────────────────
header "8. Audit Log"
AUDIT_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/audit-log" -H "x-api-key: $API_KEY")
assert_status "GET /audit-log" "200" "$AUDIT_STATUS"

# ──────────────────────────────────────────
header "9. Admin Auth Guard"
NOAUTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/policies")
assert_status "GET /policies without API key → 401" "401" "$NOAUTH_STATUS"

BADAUTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/policies" -H "x-api-key: wrong-key")
assert_status "GET /policies with bad API key → 401" "401" "$BADAUTH_STATUS"

# ──────────────────────────────────────────
header "10. Policy Toggle"
TOGGLE_RESP=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$BASE_URL/policies/$POLICY_ID/toggle" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"isActive": false}')
assert_status "PATCH toggle policy off" "200" "$TOGGLE_RESP"

# Re-enable
curl -s -o /dev/null -X PATCH "$BASE_URL/policies/$POLICY_ID/toggle" \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"isActive": true}'

# ──────────────────────────────────────────
header "RESULTS"
echo ""
echo "  Passed: $PASS"
echo "  Failed: $FAIL"
echo ""

if [ "$FAIL" -gt 0 ]; then
  red "Some tests failed!"
  exit 1
else
  green "All tests passed!"
fi
