# Contributing to Arbor Server

Thanks for your interest in contributing to Arbor! This guide will help you get started.

## Development Setup

1. **Prerequisites**: Node.js 18+, PostgreSQL 15+, Docker (optional)
2. **Clone and install**:
   ```bash
   git clone <repo-url>
   cd arbor-server
   npm install
   ```
3. **Configure environment**: Copy `.env.example` to `.env` and fill in your PostgreSQL credentials.
4. **Start the database**:
   ```bash
   docker compose up -d postgres
   ```
5. **Run migrations**:
   ```bash
   npm run migration:run
   ```
6. **Start the server**:
   ```bash
   npm run start:dev
   ```

## Project Structure

```
src/
  admin-auth/    # API key guard for admin endpoints
  audit/         # Authorization audit log
  authorize/     # Core authorization evaluation endpoint
  cedar/         # Cedar WASM integration
  migrations/    # TypeORM database migrations
  policies/      # Cedar policy CRUD
  schema/        # Cedar schema management
  signing/       # RS256 JWT signing + JWKS
admin-ui/        # Nuxt 3 admin dashboard
```

## Making Changes

1. Create a feature branch from `main`.
2. Make your changes with clear, focused commits.
3. Ensure the build passes: `npm run build`
4. Run the E2E tests: `bash test-e2e.sh`
5. Open a pull request with a clear description of your changes.

## Code Style

- Follow the existing NestJS module/service/controller pattern.
- Use TypeScript strict mode.
- Add `@ApiProperty` decorators to any new DTOs for Swagger documentation.
- Guard admin endpoints with `AdminAuthGuard`.

## Reporting Issues

Open a GitHub issue with:
- A clear title and description
- Steps to reproduce (if a bug)
- Expected vs actual behavior
- Environment details (Node version, OS, etc.)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
