FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig*.json nest-cli.json ./
COPY src/ src/

RUN npm run build

# Prerender the admin UI as a static site. ARBOR_API_URL='' makes the UI call the
# API relative to its own origin, since it is served by this same server.
FROM node:22-alpine AS admin-ui

WORKDIR /ui

# pnpm, not npm: npm mis-resolves the platform-specific native bindings that
# oxc/rollup ship as optional deps (npm/cli#4828), which breaks `nuxt generate`.
RUN corepack enable

COPY admin-ui/package.json admin-ui/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY admin-ui/ ./
ENV ARBOR_API_URL=""
RUN pnpm run generate

FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=admin-ui /ui/.output/public ./public/admin

EXPOSE 3100

CMD ["node", "dist/main"]
