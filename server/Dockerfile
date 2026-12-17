
# ==================================================
# Stage 1: Python scheduler dependencies
# ==================================================
FROM python:3.12-slim-bookworm AS python-deps

WORKDIR /app

COPY scheduler/requirements.txt /tmp/requirements.txt

RUN python -m venv /opt/scheduler-venv \
    && /opt/scheduler-venv/bin/pip install \
       --no-cache-dir \
       --timeout 600 \
       --retries 10 \
       -r /tmp/requirements.txt \
    && rm -rf \
       /opt/scheduler-venv/lib/python3.12/site-packages/pip \
       /opt/scheduler-venv/lib/python3.12/site-packages/pip-*.dist-info \
       /opt/scheduler-venv/lib/python3.12/site-packages/pandas/tests \
    && find /opt/scheduler-venv -type d -name __pycache__ \
       -prune -exec rm -rf {} +


# ==================================================
# Stage 2: Node.js build
# ==================================================
FROM node:22-bookworm-slim AS build

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./

RUN npm ci

COPY server/ ./
COPY scheduler/ /app/scheduler/

# Prisma 7 reads DATABASE_URL during generation
ENV DATABASE_URL=mysql://build:build@127.0.0.1:3306/build

RUN npx prisma generate \
    && npm run build


# ==================================================
# Stage 3: Node.js runtime
# ==================================================
FROM node:22-bookworm-slim AS node-runtime


# ==================================================
# Stage 4: Final runtime
# ==================================================
FROM python:3.12-slim-bookworm AS runtime

ENV NODE_ENV=production \
    PORT=5000 \
    PYTHON_EXECUTABLE=/opt/scheduler-venv/bin/python \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       openssl \
       ca-certificates \
       libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

# Copy Node.js runtime
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node

COPY --from=node-runtime /usr/local/lib/node_modules \
    /usr/local/lib/node_modules

RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js \
       /usr/local/bin/npm \
    && ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js \
       /usr/local/bin/npx

WORKDIR /app/server

# Install production dependencies
COPY server/package.json server/package-lock.json ./

RUN npm ci --omit=dev \
    && npm install --no-save --omit=dev prisma@^7.10.1 \
    && npm cache clean --force

# Copy compiled backend
COPY --chown=1000:1000 --from=build \
    /app/server/dist ./dist

# Copy Prisma schema and migrations
COPY --chown=1000:1000 --from=build \
    /app/server/prisma/schema.prisma ./prisma/schema.prisma

COPY --chown=1000:1000 --from=build \
    /app/server/prisma/migrations ./prisma/migrations

COPY --chown=1000:1000 --from=build \
    /app/server/prisma7.config.ts ./prisma7.config.ts

# Copy scheduler
COPY --chown=1000:1000 --from=build \
    /app/scheduler/ /app/scheduler/

# Copy Python virtual environment
COPY --chown=1000:1000 --from=python-deps \
    /opt/scheduler-venv /opt/scheduler-venv

# Create non-root user
RUN groupadd --gid 1000 node \
    && useradd --uid 1000 --gid 1000 \
       --create-home \
       --shell /usr/sbin/nologin node

USER node

EXPOSE 5000

CMD ["node", "dist/app.js"]
