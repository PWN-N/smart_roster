FROM python:3.12-slim-bookworm AS python-deps

COPY scheduler/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/scheduler-venv \
    && /opt/scheduler-venv/bin/pip install --no-cache-dir --timeout 600 --retries 10 -r /tmp/requirements.txt \
    && rm -rf /opt/scheduler-venv/lib/python3.12/site-packages/pip \
        /opt/scheduler-venv/lib/python3.12/site-packages/pip-*.dist-info \
        /opt/scheduler-venv/lib/python3.12/site-packages/setuptools \
        /opt/scheduler-venv/lib/python3.12/site-packages/setuptools-*.dist-info \
        /opt/scheduler-venv/lib/python3.12/site-packages/wheel \
        /opt/scheduler-venv/lib/python3.12/site-packages/wheel-*.dist-info \
        /opt/scheduler-venv/lib/python3.12/site-packages/_distutils_hack \
        /opt/scheduler-venv/lib/python3.12/site-packages/pkg_resources \
    && rm -rf /usr/local/lib/python3.12/site-packages \
        /usr/local/lib/python3.12/ensurepip \
        /usr/local/lib/python3.12/idlelib \
        /usr/local/lib/python3.12/tkinter \
        /usr/local/lib/python3.12/turtledemo \
        /usr/local/lib/python3.12/test \
    && find /opt/scheduler-venv /usr/local/lib/python3.12 -type d -name __pycache__ -prune -exec rm -rf {} +

FROM node:22-bookworm-slim AS build

RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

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
    PYTHON_EXECUTABLE=/opt/scheduler-venv/bin/python \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev \
    && npm install --no-save --omit=dev prisma@^7.10.1 \
    && npm cache clean --force

COPY --from=build /app/server/dist ./dist
COPY --from=build /app/server/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=build /app/server/prisma/migrations ./prisma/migrations
COPY --from=build /app/server/prisma7.config.ts ./prisma7.config.ts
COPY --from=build /app/scheduler/ /app/scheduler/
COPY --from=python-deps /usr/local/bin/python3.12 /usr/local/bin/python3.12
COPY --from=python-deps /usr/local/lib/libpython3.12.so.1.0 /usr/local/lib/libpython3.12.so.1.0
COPY --from=python-deps /usr/local/lib/python3.12 /usr/local/lib/python3.12
COPY --from=python-deps /opt/scheduler-venv /opt/scheduler-venv

RUN ln -s /usr/local/bin/python3.12 /usr/local/bin/python3

USER node

EXPOSE 5000

CMD ["node", "dist/app.js"]
