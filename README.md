# Arbor Server

> **Arbor** (Latin: *tree*) — A project-agnostic Cedar authorization platform with signed decisions.

Arbor Server evaluates [Cedar](https://www.cedarpolicy.com/) authorization requests and returns cryptographically signed JWT decisions. It knows nothing about your business domain — your application provides the entities, and Arbor provides the verdict.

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

## Quick Start

```bash
# 1. Clone and enter the repo
git clone https://github.com/yourorg/arbor-server.git
cd arbor-server

# 2. Generate RSA keys and create .env
bash setup.sh

# 3. Edit .env — set DATABASE_PASSWORD and ADMIN_API_KEY
nano .env

# 4. Start with Docker Compose
docker compose up -d

# 5. Verify
curl http://localhost:3100/health
# {"status":"ok","timestamp":"..."}
```

## API Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `POST` | `/authorize` | network | Evaluate + sign (called by consumers) |
| `POST` | `/test-authz` | admin | Dry-run evaluation (for admin UI) |
| `GET` | `/.well-known/jwks.json` | none | Public key distribution |
| `GET` | `/policies` | admin | List policies (filters: `isActive`, `tags`) |
| `GET` | `/policies/:id` | admin | Get single policy |
| `POST` | `/policies` | admin | Create policy (validates against schema) |
| `PUT` | `/policies/:id` | admin | Update policy |
| `PATCH` | `/policies/:id/toggle` | admin | Activate/deactivate |
| `DELETE` | `/policies/:id` | admin | Delete policy |
| `POST` | `/policies/validate` | admin | Validate Cedar syntax + schema |
| `GET` | `/schema` | admin | Get current Cedar schema |
| `PUT` | `/schema` | admin | Update Cedar schema |
| `GET` | `/audit-log` | admin | Query audit log (filters, pagination) |
| `GET` | `/health` | none | Health check |
| `GET` | `/api-docs` | none | Swagger UI |

### Authorization Request

```bash
curl -X POST http://localhost:3100/authorize \
  -H "Content-Type: application/json" \
  -d '{
    "principal": "Customer::\"alice\"",
    "action": "Action::\"viewPayment\"",
    "resource": "Payment::\"pay-123\"",
    "context": {},
    "entities": [
      {
        "uid": {"type": "Customer", "id": "alice"},
        "attrs": {"verified": true},
        "parents": []
      },
      {
        "uid": {"type": "Payment", "id": "pay-123"},
        "attrs": {"amount": 500, "status": "pending"},
        "parents": []
      }
    ]
  }'
```

Response:

```json
{
  "decision": "Allow",
  "token": "eyJhbGciOiJSUzI1NiIs...",
  "diagnostics": {
    "reason": ["policy0"],
    "errors": []
  }
}
```

The `token` is an RS256 JWT containing the decision, request binding (principal, action, resource), context hash, entity hash, and a nonce. Consumer services verify this token — never trust the plain `decision` field alone.

### Creating a Policy

```bash
curl -X POST http://localhost:3100/policies \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-admin-key" \
  -d '{
    "name": "Customers can view their payments",
    "policyText": "permit(principal is Customer, action == Action::\"viewPayment\", resource is Payment);",
    "tags": ["customer", "payments"]
  }'
```

## Configuration

All configuration is via environment variables:

```bash
# Database
DATABASE_HOST=postgres
DATABASE_PORT=5432
DATABASE_NAME=authz
DATABASE_USER=authz
DATABASE_PASSWORD=secret

# Signing
AUTHZ_PRIVATE_KEY_FILE=/run/secrets/authz-private.pem
AUTHZ_PUBLIC_KEY_FILE=/run/secrets/authz-public.pem
AUTHZ_KEY_ID=key-2026-03
AUTHZ_DECISION_TTL_SECONDS=5        # JWT expiry

# Key rotation (optional)
AUTHZ_PREV_PUBLIC_KEY_FILE=
AUTHZ_PREV_KEY_ID=

# Admin auth
ADMIN_AUTH_MODE=api_key              # or "jwt"
ADMIN_API_KEY=change-me

# Service
PORT=3100

# Optional
VALIDATE_ENTITIES_AGAINST_SCHEMA=false
AUDIT_LOG_ENABLED=true
```

## Admin UI

The bundled admin UI is available at `/admin` when deployed. It provides:

- **Dashboard** — policy counts, recent decisions, allow/deny stats
- **Policy Manager** — list, create, edit, toggle, delete policies
- **Policy Builder** — form-based policy creation with live Cedar preview
- **Test Bench** — dry-run authorization evaluations
- **Audit Log** — searchable history of all authorization decisions
- **Schema Editor** — manage the Cedar schema

## Project Structure

```
arbor-server/
├── src/
│   ├── app.module.ts
│   ├── main.ts
│   ├── health.controller.ts
│   ├── cedar/              # Cedar WASM engine wrapper
│   ├── policies/           # Policy CRUD + cache
│   ├── schema/             # Cedar schema management
│   ├── authorize/          # POST /authorize + /test-authz
│   ├── signing/            # RSA key management + JWT signing + JWKS
│   ├── audit/              # Audit log
│   ├── admin-auth/         # Admin API key guard
│   └── migrations/         # TypeORM migrations
├── admin-ui/               # Nuxt 3 admin interface
├── docker-compose.yml
├── Dockerfile
└── setup.sh
```

## Security

- Private key never leaves the server container
- JWKS endpoint is public (serves only public keys)
- Signed decisions expire in configurable TTL (default 5s)
- Nonce prevents replay attacks
- Request binding prevents token reuse across requests
- Context and entity hashes prevent tampering
- Schema validation prevents invalid policies
- Admin endpoints require API key or JWT authentication

## Client Library

Use [`@arbor-authz/nestjs`](../arbor-nestjs) to integrate Arbor into your NestJS application. It handles entity resolution, authorization requests, token verification, and replay prevention automatically.

## License

MIT
