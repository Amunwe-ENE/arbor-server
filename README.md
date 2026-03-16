# Arbor Server

> **Arbor** (Latin: *tree*) — A project-agnostic Cedar authorization platform with signed decisions.

Arbor Server evaluates [Cedar](https://www.cedarpolicy.com/) authorization requests and returns cryptographically signed JWT decisions. It knows nothing about your business domain — your application provides the entities, and Arbor provides the verdict.

## Table of Contents

- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [API Reference](#api-reference)
  - [Authorization](#authorization)
  - [Policies](#policies)
  - [Schema](#schema)
  - [Audit Log](#audit-log)
  - [JWKS](#jwks)
- [Cedar Policy Guide](#cedar-policy-guide)
- [Admin UI](#admin-ui)
- [Key Rotation](#key-rotation)
- [Deployment](#deployment)
- [Security Model](#security-model)
- [Client Library](#client-library)
- [Project Structure](#project-structure)
- [Troubleshooting](#troubleshooting)

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  arbor-server                                           │
│                                                         │
│  Cedar WASM engine ─► Evaluate authorization requests   │
│  PostgreSQL        ─► Store policies, schema, audit log │
│  RS256 signing     ─► Sign decisions as JWTs            │
│  JWKS endpoint     ─► Distribute public keys            │
│  Admin UI          ─► Manage policies via browser       │
└─────────────────────────────────────────────────────────┘
         ▲                          │
         │ POST /authorize          │ signed JWT
         │ (entities from caller)   ▼
┌─────────────────────────────────────────────────────────┐
│  Your NestJS app (using @arbor-authz/nestjs)            │
│                                                         │
│  AuthzGuard ─► Resolves entities from YOUR database     │
│             ─► Calls arbor-server                       │
│             ─► Verifies signed decision                 │
└─────────────────────────────────────────────────────────┘
```

Arbor is **domain-agnostic** — it doesn't know what a "customer" or "payment" is. Your application defines entity types via Cedar schema, writes policies that reference those types, and sends entity data with each authorization request. Arbor just evaluates and signs.

## Quick Start

### Prerequisites

- Docker and Docker Compose
- OpenSSL (for key generation)

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/Amunwe-ENE/arbor-server.git
cd arbor-server

# 2. Generate RSA keys and .env file
bash setup.sh

# 3. Set your secrets in .env
# At minimum, change DATABASE_PASSWORD and ADMIN_API_KEY
nano .env

# 4. Start everything
docker compose up -d

# 5. Verify it's running
curl http://localhost:3100/health
# → {"status":"ok","timestamp":"..."}
```

### Your first policy

```bash
# Define a Cedar schema (what entity types exist)
curl -X PUT http://localhost:3100/schema \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{
    "schemaText": "entity User { role: String, active: Bool }; entity Document { owner: String }; action read appliesTo { principal: User, resource: Document }; action write appliesTo { principal: User, resource: Document };",
    "updatedBy": "admin"
  }'

# Create a policy
curl -X POST http://localhost:3100/policies \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{
    "name": "Active users can read documents",
    "policyText": "permit(principal is User, action == Action::\"read\", resource is Document) when { principal.active == true };",
    "tags": ["documents", "read"]
  }'

# Test it (dry-run, no signing or audit)
curl -X POST http://localhost:3100/test-authz \
  -H "Content-Type: application/json" \
  -d '{
    "principal": "User::\"alice\"",
    "action": "Action::\"read\"",
    "resource": "Document::\"doc-1\"",
    "context": {},
    "entities": [
      {"uid": {"type": "User", "id": "alice"}, "attrs": {"role": "editor", "active": true}, "parents": []},
      {"uid": {"type": "Document", "id": "doc-1"}, "attrs": {"owner": "alice"}, "parents": []}
    ]
  }'
# → {"decision":"Allow","determining_policies":["policy0"],...}

# Make a real authorization request (signed + audited)
curl -X POST http://localhost:3100/authorize \
  -H "Content-Type: application/json" \
  -d '{
    "principal": "User::\"alice\"",
    "action": "Action::\"read\"",
    "resource": "Document::\"doc-1\"",
    "context": {},
    "entities": [
      {"uid": {"type": "User", "id": "alice"}, "attrs": {"role": "editor", "active": true}, "parents": []},
      {"uid": {"type": "Document", "id": "doc-1"}, "attrs": {"owner": "alice"}, "parents": []}
    ]
  }'
# → {"decision":"Allow","token":"eyJhbGciOiJSUzI1NiIs...","diagnostics":{...}}
```

---

## Configuration

All configuration is via environment variables. See `.env.example` for defaults.

### Required

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_PASSWORD` | PostgreSQL password | `strong-password-here` |
| `ADMIN_API_KEY` | API key for admin endpoints | `my-secret-admin-key` |

### Database

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_HOST` | `localhost` | PostgreSQL host |
| `DATABASE_PORT` | `5432` | PostgreSQL port |
| `DATABASE_NAME` | `authz` | Database name |
| `DATABASE_USER` | `authz` | Database user |
| `DATABASE_PASSWORD` | — | Database password |

### Signing & Keys

| Variable | Default | Description |
|----------|---------|-------------|
| `AUTHZ_PRIVATE_KEY_FILE` | `./keys/authz-private.pem` | Path to RSA private key (PEM) |
| `AUTHZ_PUBLIC_KEY_FILE` | `./keys/authz-public.pem` | Path to RSA public key (PEM) |
| `AUTHZ_KEY_ID` | `key-001` | Key ID included in JWKS and JWT headers |
| `AUTHZ_DECISION_TTL_SECONDS` | `5` | JWT expiry for signed decisions |
| `AUTHZ_PREV_PUBLIC_KEY_FILE` | — | Previous public key (for key rotation) |
| `AUTHZ_PREV_KEY_ID` | — | Previous key ID (for key rotation) |

### Admin Auth

| Variable | Default | Description |
|----------|---------|-------------|
| `ADMIN_AUTH_MODE` | `api_key` | `api_key` or `jwt` |
| `ADMIN_API_KEY` | — | API key (when mode is `api_key`) |

### Service

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3100` | HTTP port |
| `NODE_ENV` | `development` | Environment |
| `LOG_LEVEL` | `info` | Log level |

### Optional Features

| Variable | Default | Description |
|----------|---------|-------------|
| `AUDIT_LOG_ENABLED` | `true` | Enable/disable audit logging |
| `AUDIT_LOG_RETENTION_DAYS` | `90` | Auto-delete audit entries older than this |

---

## API Reference

### Authorization

#### `POST /authorize` — Evaluate and sign

The primary endpoint. Evaluates a Cedar authorization request against all active policies and returns a signed JWT decision.

**Request:**

```json
{
  "principal": "User::\"alice\"",
  "action": "Action::\"viewDocument\"",
  "resource": "Document::\"doc-42\"",
  "context": {
    "ip": "10.0.0.1",
    "time": "2026-03-17T10:00:00Z"
  },
  "entities": [
    {
      "uid": { "type": "User", "id": "alice" },
      "attrs": { "role": "editor", "department": "engineering" },
      "parents": [{ "type": "Team", "id": "eng" }]
    },
    {
      "uid": { "type": "Document", "id": "doc-42" },
      "attrs": { "classification": "internal", "owner": "bob" },
      "parents": [{ "type": "Folder", "id": "shared" }]
    }
  ]
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `principal` | `string` | Yes | Cedar principal reference (e.g., `User::"alice"`) |
| `action` | `string` | Yes | Cedar action reference (e.g., `Action::"viewDocument"`) |
| `resource` | `string` | Yes | Cedar resource reference (e.g., `Document::"doc-42"`) |
| `context` | `object` | No | Additional context for policy conditions |
| `entities` | `array` | Yes | Cedar entities with `uid`, `attrs`, and `parents` |

**Response (201):**

```json
{
  "decision": "Allow",
  "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImtleS0wMDEifQ...",
  "diagnostics": {
    "reason": ["policy0"],
    "errors": []
  }
}
```

| Field | Description |
|-------|-------------|
| `decision` | `"Allow"` or `"Deny"` |
| `token` | RS256-signed JWT containing the decision, request binding, context hash, entity hash, and nonce |
| `diagnostics.reason` | Policy IDs that contributed to the decision |
| `diagnostics.errors` | Any evaluation errors |

**The signed token contains:**

```json
{
  "dec": "Allow",
  "pri": "User::\"alice\"",
  "act": "Action::\"viewDocument\"",
  "res": "Document::\"doc-42\"",
  "chash": "sha256:abc123...",
  "ehash": "sha256:def456...",
  "jti": "550e8400-e29b-41d4-a716-446655440000",
  "iat": 1710671234,
  "exp": 1710671239
}
```

> **Important:** Consumer services should verify the signed `token`, not trust the plain `decision` field. The `@arbor-authz/nestjs` client does this automatically.

---

#### `POST /test-authz` — Dry-run evaluation

Same evaluation logic but without signing, audit logging, or nonce generation. Use this for testing and debugging policies.

**Request:** Same as `/authorize`

**Response (201):**

```json
{
  "decision": "Allow",
  "determining_policies": ["policy0"],
  "all_policies_evaluated": 5,
  "entities_received": 2,
  "evaluation_time_ms": 1
}
```

---

### Policies

All policy endpoints require the `x-api-key` header.

#### `POST /policies` — Create a policy

```bash
curl -X POST http://localhost:3100/policies \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{
    "name": "Editors can update documents",
    "description": "Allow users with editor role to update any document",
    "policyText": "permit(principal is User, action == Action::\"updateDocument\", resource is Document) when { principal.role == \"editor\" };",
    "tags": ["documents", "editors"],
    "isActive": true,
    "createdBy": "admin@example.com"
  }'
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `name` | `string` | Yes | — | Human-readable policy name |
| `description` | `string` | No | `""` | Policy description |
| `policyText` | `string` | Yes | — | Cedar policy text |
| `tags` | `string[]` | No | `[]` | Tags for filtering |
| `isActive` | `boolean` | No | `true` | Whether the policy is evaluated |
| `createdBy` | `string` | No | `""` | Who created the policy |

**Response (201):**

```json
{
  "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "name": "Editors can update documents",
  "description": "Allow users with editor role to update any document",
  "policyText": "permit(...);",
  "isActive": true,
  "tags": ["documents", "editors"],
  "createdBy": "admin@example.com",
  "createdAt": "2026-03-17T10:00:00.000Z",
  "updatedAt": "2026-03-17T10:00:00.000Z"
}
```

---

#### `GET /policies` — List policies

```bash
# List all policies
curl http://localhost:3100/policies -H "x-api-key: your-admin-key"

# Filter by active status
curl "http://localhost:3100/policies?isActive=true" -H "x-api-key: your-admin-key"

# Filter by tags
curl "http://localhost:3100/policies?tags=documents,editors" -H "x-api-key: your-admin-key"
```

| Query Param | Description |
|-------------|-------------|
| `isActive` | `true` or `false` |
| `tags` | Comma-separated tag list |

---

#### `GET /policies/:id` — Get a single policy

```bash
curl http://localhost:3100/policies/f47ac10b-58cc-4372-a567-0e02b2c3d479 \
  -H "x-api-key: your-admin-key"
```

---

#### `PUT /policies/:id` — Update a policy

```bash
curl -X PUT http://localhost:3100/policies/f47ac10b-... \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{
    "name": "Updated policy name",
    "policyText": "permit(principal is User, action == Action::\"updateDocument\", resource is Document);"
  }'
```

All fields are optional — only the provided fields are updated.

---

#### `PATCH /policies/:id/toggle` — Activate/deactivate

```bash
# Deactivate a policy (excluded from evaluation)
curl -X PATCH http://localhost:3100/policies/f47ac10b-.../toggle \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{"isActive": false}'

# Re-activate
curl -X PATCH http://localhost:3100/policies/f47ac10b-.../toggle \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{"isActive": true}'
```

Deactivated policies are stored but not included in authorization evaluations. This lets you safely disable a policy without deleting it.

---

#### `DELETE /policies/:id` — Delete a policy

```bash
curl -X DELETE http://localhost:3100/policies/f47ac10b-... \
  -H "x-api-key: your-admin-key"
```

---

#### `POST /policies/validate` — Validate Cedar syntax

Check if Cedar policy text is syntactically valid without saving it.

```bash
curl -X POST http://localhost:3100/policies/validate \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{"policyText": "permit(principal, action, resource);"}'
```

**Response:**

```json
{ "valid": true, "errors": [] }
```

```json
{ "valid": false, "errors": ["unexpected token `foo`"] }
```

---

### Schema

The Cedar schema defines your entity types, their attributes, and which actions apply to which entities. Arbor uses the **human-readable Cedar schema format**.

#### `GET /schema` — Get current schema

```bash
curl http://localhost:3100/schema -H "x-api-key: your-admin-key"
```

**Response:**

```json
{
  "id": "...",
  "schemaText": "entity User { role: String }; ...",
  "updatedBy": "admin",
  "updatedAt": "2026-03-17T10:00:00.000Z"
}
```

---

#### `PUT /schema` — Update schema

```bash
curl -X PUT http://localhost:3100/schema \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{
    "schemaText": "entity User { role: String, active: Bool }; entity Team {}; entity Document { owner: String, classification: String }; action read appliesTo { principal: [User], resource: [Document] }; action write appliesTo { principal: [User], resource: [Document] }; action delete appliesTo { principal: [User], resource: [Document] };",
    "updatedBy": "admin"
  }'
```

The schema is validated on save — if the Cedar syntax is invalid, the request is rejected with a 400 error and the validation errors.

---

### Audit Log

Every `/authorize` request is logged with the decision, timing, and signed token.

#### `GET /audit-log` — Query audit log

```bash
# Get recent entries
curl "http://localhost:3100/audit-log?limit=20" -H "x-api-key: your-admin-key"

# Filter by principal
curl "http://localhost:3100/audit-log?principal=User::\"alice\"" -H "x-api-key: your-admin-key"

# Filter by decision
curl "http://localhost:3100/audit-log?decision=Deny&limit=50" -H "x-api-key: your-admin-key"

# Filter by date range
curl "http://localhost:3100/audit-log?from=2026-03-01&to=2026-03-17" -H "x-api-key: your-admin-key"

# Combine filters with pagination
curl "http://localhost:3100/audit-log?decision=Allow&principal=User::\"alice\"&limit=25&offset=50" \
  -H "x-api-key: your-admin-key"
```

| Query Param | Description |
|-------------|-------------|
| `principal` | Filter by principal string |
| `action` | Filter by action string |
| `decision` | `Allow` or `Deny` |
| `from` | Start date (ISO 8601 or `YYYY-MM-DD`) |
| `to` | End date |
| `limit` | Page size (default: 25) |
| `offset` | Skip N entries |

**Response:**

```json
{
  "data": [
    {
      "id": "...",
      "principal": "User::\"alice\"",
      "action": "Action::\"viewDocument\"",
      "resource": "Document::\"doc-42\"",
      "contextHash": "sha256:abc123...",
      "decision": "Allow",
      "reasons": { "reason": ["policy0"], "errors": [] },
      "signedToken": "eyJhbGciOi...",
      "durationMs": 2,
      "callerIp": "10.0.0.1",
      "createdAt": "2026-03-17T10:00:00.000Z"
    }
  ],
  "total": 142
}
```

---

### JWKS

#### `GET /.well-known/jwks.json` — Public keys

No authentication required. Consumer services use this to verify signed decisions.

```bash
curl http://localhost:3100/.well-known/jwks.json
```

**Response:**

```json
{
  "keys": [
    {
      "kty": "RSA",
      "kid": "key-001",
      "use": "sig",
      "alg": "RS256",
      "n": "...",
      "e": "AQAB"
    }
  ]
}
```

During [key rotation](#key-rotation), both the current and previous keys are served.

---

### Other Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /health` | Returns `{"status":"ok","timestamp":"..."}` |
| `GET /api-docs` | Swagger UI with interactive API documentation |

---

## Cedar Policy Guide

### Policy basics

Cedar policies are either `permit` (allow) or `forbid` (deny). The **default is deny** — if no `permit` policy matches, the request is denied. If both a `permit` and `forbid` match, `forbid` wins.

```cedar
// Basic permit — allow all users to read documents
permit(
  principal is User,
  action == Action::"read",
  resource is Document
);
```

### Attribute-based policies

Use `when` clauses to check attributes on principals, resources, or context:

```cedar
// Only active users can write
permit(
  principal is User,
  action == Action::"write",
  resource is Document
)
when { principal.active == true };

// Only the document owner can delete
permit(
  principal is User,
  action == Action::"delete",
  resource is Document
)
when { resource.owner == principal.uid.id };

// Limit by context
permit(
  principal is User,
  action == Action::"transfer",
  resource is Account
)
when { context.amount < 10000 };
```

### Group-based policies

Use `parents` in your entities and the `in` operator to model group membership:

```cedar
// Members of the admin team can do anything
permit(
  principal in Team::"admins",
  action,
  resource
);

// Members of the engineering org can read internal docs
permit(
  principal in Org::"engineering",
  action == Action::"read",
  resource is Document
)
when { resource.classification == "internal" };
```

Your entity resolver sends the group relationships:

```json
{
  "uid": { "type": "User", "id": "alice" },
  "attrs": { "role": "engineer" },
  "parents": [
    { "type": "Team", "id": "admins" },
    { "type": "Org", "id": "engineering" }
  ]
}
```

### Forbid policies

Use `forbid` to explicitly deny access. Forbid always wins over permit:

```cedar
// Block suspended users from everything
forbid(
  principal is User,
  action,
  resource
)
when { principal.suspended == true };

// Block access outside business hours (context-based)
forbid(
  principal,
  action,
  resource
)
when { context.hour < 9 || context.hour > 17 }
unless { principal in Team::"oncall" };
```

### Multiple actions

```cedar
// Allow one specific action
permit(principal is User, action == Action::"read", resource is Document);

// Allow any action (wildcard)
permit(principal in Team::"admins", action, resource);
```

### Real-world policy set example

Here's a complete policy set for a document management system:

```cedar
// 1. All active users can read public documents
permit(
  principal is User,
  action == Action::"read",
  resource is Document
)
when {
  principal.active == true &&
  resource.classification == "public"
};

// 2. Users can read internal docs in their own org
permit(
  principal is User,
  action == Action::"read",
  resource is Document
)
when {
  resource.classification == "internal" &&
  principal.orgId == resource.orgId
};

// 3. Document owners can update and delete their docs
permit(
  principal is User,
  action == Action::"update",
  resource is Document
)
when { resource.owner == principal.uid.id };

permit(
  principal is User,
  action == Action::"delete",
  resource is Document
)
when { resource.owner == principal.uid.id };

// 4. Admins can do anything
permit(
  principal in Role::"admin",
  action,
  resource
);

// 5. Block suspended users from everything
forbid(
  principal is User,
  action,
  resource
)
when { principal.suspended == true };
```

### Schema example

The schema defines what entity types, attributes, and actions are valid:

```cedar
entity User {
  role: String,
  active: Bool,
  suspended: Bool,
  orgId: String
};

entity Role {};

entity Team {};

entity Org {};

entity Document {
  owner: String,
  classification: String,
  orgId: String
};

action read appliesTo {
  principal: [User],
  resource: [Document]
};

action write appliesTo {
  principal: [User],
  resource: [Document]
};

action update appliesTo {
  principal: [User],
  resource: [Document]
};

action delete appliesTo {
  principal: [User],
  resource: [Document]
};
```

---

## Admin UI

The bundled admin UI runs at `/admin` on the Arbor server (served separately via Nuxt). It provides:

- **Dashboard** — Policy counts, recent decisions, allow/deny ratio
- **Policy Manager** — Create, edit, toggle, delete policies with search and tag filters
- **Policy Builder** — Form-based policy creation with live Cedar preview (no need to write Cedar by hand)
- **Test Bench** — Dry-run authorization evaluations with custom principal/action/resource/entities
- **Schema Editor** — View and edit the Cedar schema in human-readable format
- **Audit Log** — Searchable, paginated history of all authorization decisions with detail view

### Running the Admin UI locally

```bash
cd admin-ui
npm install
npm run dev
# → http://localhost:3000/admin
```

Set `ARBOR_API_URL` to point to your Arbor server if it's not at `localhost:3100`:

```bash
ARBOR_API_URL=http://arbor-server:3100 npm run dev
```

---

## Key Rotation

Arbor supports zero-downtime key rotation:

### 1. Generate a new key pair

```bash
openssl genrsa -out keys/authz-private-new.pem 2048
openssl rsa -in keys/authz-private-new.pem -pubout -out keys/authz-public-new.pem
```

### 2. Update environment variables

```bash
# New key becomes primary
AUTHZ_PRIVATE_KEY_FILE=./keys/authz-private-new.pem
AUTHZ_PUBLIC_KEY_FILE=./keys/authz-public-new.pem
AUTHZ_KEY_ID=key-002

# Old key stays for verification during transition
AUTHZ_PREV_PUBLIC_KEY_FILE=./keys/authz-public.pem
AUTHZ_PREV_KEY_ID=key-001
```

### 3. Restart the server

```bash
docker compose up -d --build server
```

During the transition period, the JWKS endpoint serves both keys. Consumer services (using `@arbor-authz/nestjs`) will automatically pick up the new key via JWKS refresh. After all consumers have refreshed, remove the `AUTHZ_PREV_*` variables.

---

## Deployment

### Docker Compose (recommended for getting started)

```bash
bash setup.sh     # generate keys + .env
nano .env         # set passwords
docker compose up -d
```

The `docker-compose.yml` includes:
- **PostgreSQL 16** — persistent data storage
- **Arbor Server** — Node.js 22 Alpine, multi-stage build
- **Secrets** — RSA keys mounted via Docker secrets (not env vars)

### Production considerations

- **Use Docker secrets or a vault** for the RSA private key — never bake it into the image
- **Set strong values** for `DATABASE_PASSWORD` and `ADMIN_API_KEY`
- **Put Arbor behind a reverse proxy** (nginx, Traefik) for TLS termination
- **Restrict network access** — only your application servers should reach `/authorize`; admin endpoints should be on an internal network or VPN
- **Monitor the audit log** — set up alerts on unusual deny patterns
- **Set `AUTHZ_DECISION_TTL_SECONDS`** based on your latency tolerance (shorter = more secure, longer = more tolerant of clock drift)

### Health checks

```bash
# Simple health check
curl http://localhost:3100/health

# Kubernetes-style readiness probe
# GET /health returns 200 when the server is ready to handle requests
```

---

## Security Model

### Decision signing

Every authorization decision is signed with RS256 (2048-bit RSA). The signed JWT contains:

| Claim | Purpose |
|-------|---------|
| `dec` | The decision (`Allow` / `Deny`) |
| `pri` | The principal from the request |
| `act` | The action from the request |
| `res` | The resource from the request |
| `chash` | SHA-256 hash of the context object |
| `ehash` | SHA-256 hash of the entities array |
| `jti` | Unique nonce (UUID v4) |
| `iat` | Issued-at timestamp |
| `exp` | Expiry timestamp (default: 5 seconds after `iat`) |

### What this prevents

| Attack | Prevention |
|--------|------------|
| **Forged decisions** | RS256 signature — only the server has the private key |
| **Tampered decisions** | JWT integrity — any modification invalidates the signature |
| **Replay attacks** | Nonce (`jti`) — each token can only be used once |
| **Stale decisions** | Short TTL — tokens expire in 5 seconds by default |
| **Cross-request reuse** | Request binding — principal, action, resource are embedded |
| **Context tampering** | Context hash — SHA-256 of the full context object |
| **Entity tampering** | Entity hash — SHA-256 of the full entities array |

### Admin endpoint protection

All policy, schema, and audit endpoints require the `x-api-key` header. The key is validated against the `ADMIN_API_KEY` environment variable.

### Private key security

- The RSA private key is mounted via Docker secrets (not environment variables)
- It never leaves the server container
- Only the public key is exposed via the JWKS endpoint

---

## Client Library

Use [`@arbor-authz/nestjs`](https://www.npmjs.com/package/@arbor-authz/nestjs) to integrate Arbor into your NestJS application:

```bash
npm install @arbor-authz/nestjs
```

It handles:
- Entity resolution from your database
- Authorization requests to Arbor
- RS256 token verification via JWKS
- Nonce-based replay prevention
- Request binding validation
- Route-level decorators (`@CedarAction`, `@CedarResource`, `@CedarContext`, `@SkipAuthz`)

See the [client library documentation](https://github.com/Amunwe-ENE/arbor-nestjs) for full usage guide and examples.

---

## Project Structure

```
arbor-server/
├── src/
│   ├── app.module.ts            # Root module
│   ├── main.ts                  # Bootstrap + CORS + Swagger
│   ├── health.controller.ts     # GET /health
│   ├── cedar/                   # Cedar WASM engine wrapper
│   │   ├── cedar.service.ts     # evaluate(), checkParse(), checkParseSchema()
│   │   └── cedar.interfaces.ts  # CedarEntity, EvaluateInput, etc.
│   ├── authorize/               # Authorization endpoints
│   │   ├── authorize.controller.ts  # POST /authorize, POST /test-authz
│   │   └── authorize.service.ts     # Evaluation + signing + audit
│   ├── policies/                # Policy CRUD + caching
│   │   ├── policies.controller.ts
│   │   ├── policies.service.ts
│   │   └── policy.entity.ts
│   ├── schema/                  # Cedar schema management
│   │   ├── schema.controller.ts
│   │   ├── schema.service.ts
│   │   └── schema.entity.ts
│   ├── signing/                 # RSA key management + JWT signing
│   │   ├── signing.service.ts   # sign()
│   │   ├── key.service.ts       # Key loading + JWKS generation
│   │   └── jwks.controller.ts   # GET /.well-known/jwks.json
│   ├── audit/                   # Audit log
│   │   ├── audit.controller.ts  # GET /audit-log
│   │   ├── audit.service.ts     # log(), findAll()
│   │   └── audit-log.entity.ts
│   └── admin-auth/              # Admin API key guard
│       ├── admin-auth.guard.ts
│       └── admin-auth.module.ts
├── admin-ui/                    # Nuxt 3 admin interface
├── docker-compose.yml
├── Dockerfile                   # Multi-stage Node.js 22 Alpine build
├── setup.sh                     # Key generation + .env setup
├── test-e2e.sh                  # End-to-end test script
└── .env.example
```

---

## Troubleshooting

### Server won't start

**"AUTHZ_PRIVATE_KEY_FILE not set"** — Run `bash setup.sh` to generate keys and `.env`.

**Database connection refused** — Make sure PostgreSQL is running. With Docker Compose, check `docker compose logs postgres`.

### Authorization always returns Deny

1. **Check if you have active policies:** `GET /policies?isActive=true`
2. **Use the Test Bench** (`POST /test-authz`) to see which policies matched and if there are evaluation errors
3. **Check entity types match policy types** — if your policy says `principal is Customer` but you send `{ type: "User" }`, it won't match
4. **Check action format** — actions must be `Action::"name"` format

### 401 on admin endpoints

- Make sure you're sending the `x-api-key` header
- Check the key matches `ADMIN_API_KEY` in your `.env`

### Swagger UI

Visit `http://localhost:3100/api-docs` for interactive API documentation with request/response examples.

### E2E test script

Run the included end-to-end tests to verify your deployment:

```bash
ADMIN_API_KEY=your-admin-key bash test-e2e.sh
# Tests: health, JWKS, schema, policies, authorize (allow + deny),
#        test bench, audit log, auth guard, policy toggle
```

---

## License

MIT
