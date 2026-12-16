
# --------------------------------------------------
# Stage 1: Python scheduler dependencies
# --------------------------------------------------
FROM python:3.12-slim-bookworm AS python-deps

WORKDIR /app

COPY scheduler/requirements.txt /tmp/requirements.txt

RUN python -m venv /opt/scheduler-venv \
    && /opt/scheduler-venv/bin/pip install \
       --no-cache-dir \
       --timeout 600 \
       --retries 10 \
       -r /tmp/requirements.txt


# --------------------------------------------------
# Stage 2: Node.js build
# --------------------------------------------------
FROM node:22-bookworm-slim AS build

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./

RUN npm ci

COPY server/ ./
COPY scheduler/ /app/scheduler/

ENV DATABASE_URL=mysql://build:build@127.0.0.1:3306/build

RUN npx prisma generate \
    && npm run build


# --------------------------------------------------
# Stage 3: Node.js source for runtime
# --------------------------------------------------
FROM node:22-bookworm-slim AS node-runtime


# --------------------------------------------------
# Stage 4: Final runtime
# --------------------------------------------------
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

# Copy Node.js runtime and npm
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
COPY --from=node-runtime /usr/local/lib/node_modules /usr/local/lib/node_modules

RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

WORKDIR /app/server

# Install production Node dependencies
COPY server/package.json server/package-lock.json ./

RUN npm ci --omit=dev \
    && npm install --no-save --omit=dev prisma@^7.10.1 \
    && npm cache clean --force

# Copy compiled backend
COPY --from=build /app/server/dist ./dist

# Copy Prisma files
COPY --from=build /app/server/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=build /app/server/prisma/migrations ./prisma/migrations
COPY --from=build /app/server/prisma7.config.ts ./prisma7.config.ts

# Copy scheduler
COPY --from=build /app/scheduler/ /app/scheduler/

# Copy Python environment
COPY --from=python-deps /opt/scheduler-venv /opt/scheduler-venv

# Create non-root application user
RUN groupadd --gid 1000 node \
    && useradd --uid 1000 --gid 1000 --create-home --shell /usr/sbin/nologin node \
    && chown -R node:node /app

USER node

EXPOSE 5000

CMD ["node", "dist/app.js"]
