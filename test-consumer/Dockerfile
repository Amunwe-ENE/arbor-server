FROM node:20-alpine AS builder

WORKDIR /app

# Install arbor-nestjs first
COPY ../arbor-nestjs /arbor-nestjs
WORKDIR /arbor-nestjs
RUN npm ci && npm run build

# Build consumer
WORKDIR /app
COPY package*.json ./
RUN npm ci
RUN npm install /arbor-nestjs

COPY tsconfig*.json nest-cli.json ./
COPY src/ src/

RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /arbor-nestjs /arbor-nestjs
RUN npm install /arbor-nestjs
COPY --from=builder /app/dist ./dist
EXPOSE 3200
CMD ["node", "dist/main"]
