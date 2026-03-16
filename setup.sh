#!/bin/bash
set -e

mkdir -p keys
openssl genrsa -out keys/authz-private.pem 2048
openssl rsa -in keys/authz-private.pem -pubout -out keys/authz-public.pem
cp .env.example .env

echo ""
echo "Keys generated in ./keys/"
echo "Environment file created: .env"
echo ""
echo "Edit .env (set DATABASE_PASSWORD and ADMIN_API_KEY), then run:"
echo "  docker-compose up"
