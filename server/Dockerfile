FROM python:3.12-slim-bookworm AS python-deps

COPY scheduler/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/scheduler-venv \
    && /opt/scheduler-venv/bin/pip install --no-cache-dir --timeout 600 --retries 10 -r /tmp/requirements.txt

FROM node:22-bookworm-slim AS build

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci

COPY server/ ./
COPY scheduler/ /app/scheduler/

# Prisma 7 reads DATABASE_URL from prisma7.config.ts during client generation.
ENV DATABASE_URL=mysql://build:build@127.0.0.1:3306/build
RUN npx prisma generate \
    && npm run build

FROM node:22-bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    PORT=5000 \
    PYTHON_EXECUTABLE=/opt/scheduler-venv/bin/python

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev \
    && npm install --no-save --omit=dev prisma@^7.10.1 tsx@^4.23.16 \
    && npm cache clean --force

COPY --from=build --chown=node:node /app/server/dist ./dist
COPY --from=build --chown=node:node /app/server/prisma ./prisma
COPY --from=build --chown=node:node /app/server/prisma7.config.ts ./prisma7.config.ts
COPY --from=build --chown=node:node /app/scheduler/ /app/scheduler/
COPY --from=python-deps --chown=node:node /usr/local/bin/python3.12 /usr/local/bin/python3.12
COPY --from=python-deps --chown=node:node /usr/local/lib/libpython3.12.so.1.0 /usr/local/lib/libpython3.12.so.1.0
COPY --from=python-deps --chown=node:node /usr/local/lib/python3.12 /usr/local/lib/python3.12
COPY --from=python-deps --chown=node:node /opt/scheduler-venv /opt/scheduler-venv

# Keep the container-owned interpreter and scheduler code readable by Node's
# unprivileged runtime user. No host virtual environment is copied into the image.
RUN ln -s /usr/local/bin/python3.12 /usr/local/bin/python3 \
    && chown -R node:node /app/server /app/scheduler /opt/scheduler-venv

USER node

EXPOSE 5000

CMD ["node", "dist/app.js"]
