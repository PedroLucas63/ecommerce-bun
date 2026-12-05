FROM oven/bun:1 AS builder
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY src/ ./src/
COPY public/ ./public/
COPY tsconfig.json* ./

RUN bun build --compile --target=bun-linux-x64-musl ./src/index.ts --outfile ./dist/ecommerce-bun

FROM alpine:latest
WORKDIR /app

RUN apk add --no-cache libstdc++ libgcc ca-certificates curl

HEALTHCHECK --interval=2s --timeout=2s --retries=15 \
  CMD curl -f http://localhost:3000/health || exit 1

COPY --from=builder /app/dist/ecommerce-bun ./ecommerce-bun
COPY --from=builder /app/public ./public
RUN chmod +x ./ecommerce-bun

ENV NODE_ENV=production
EXPOSE 3000

ENTRYPOINT ["./ecommerce-bun"]