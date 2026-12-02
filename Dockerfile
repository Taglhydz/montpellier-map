# syntax=docker/dockerfile:1

# ---- 1. Build: all the dependencies, compile the app, then keep only the production ones ----
FROM node:24-bookworm-slim AS build
WORKDIR /app

# Dependencies first: this layer is reused as long as package*.json do not change.
COPY package.json package-lock.json ./
# --ignore-scripts: no install script of a dependency runs during the build (supply-chain
# safety). None is needed: better-sqlite3, sharp and argon2 ship prebuilt binaries.
RUN npm ci --ignore-scripts

COPY . .
RUN npm run build && npm prune --omit=dev

# ---- 2. Run: a small image with only what the server needs ----
FROM node:24-bookworm-slim

ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_PATH=/data/montpellier-map.db \
    UPLOAD_DIR=/data/uploads \
    BODY_SIZE_LIMIT=100M

WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
# SQL migrations, applied when the server starts.
COPY --from=build --chown=node:node /app/drizzle ./drizzle
# Command-line tools (create an account, back up the database) and the code they use.
COPY --from=build --chown=node:node /app/scripts ./scripts
COPY --from=build --chown=node:node /app/src/lib ./src/lib

# Database and photos live in /data, a volume: they survive image updates.
RUN mkdir -p /data && chown node:node /data
VOLUME /data

# Never run as root: the official image has a "node" user.
USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:3000/healthz').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "build"]
