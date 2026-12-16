# Authentication and account setup

## Run with Docker Compose

1. Copy `.env.example` to `.env` and replace every sample password and the JWT secret. Use a JWT secret with at least 32 characters. Keep `.env` out of Git. Use URL-safe characters for the MySQL password because Compose forms `DATABASE_URL` from it.
2. Set `FRONTEND_URL` to the exact browser origin. Locally this is `http://localhost:8080`; on the EC2 deployment use the public HTTPS origin, such as `https://roster.example.com`.
3. Run `docker compose up --build -d`. The database stays on the private Compose network; the client publishes port 8080 by default. The server applies additive migrations with `prisma migrate deploy` before it starts.
4. Create the first administrator by running `docker compose run --rm -e ADMIN_BOOTSTRAP_EMAIL=admin@example.com -e ADMIN_BOOTSTRAP_PASSWORD='a-long-unique-password' -e ADMIN_BOOTSTRAP_NAME='Roster Admin' server npm run create-admin`. This command creates or resets that email's admin credentials, so use it only for initial setup or deliberate recovery.
5. Open the configured web origin and sign in. Public registration creates `USER` accounts only.

The Docker Compose services do not publish the MySQL or backend ports. Put the HTTPS reverse proxy in front of the client service and preserve the host and `X-Forwarded-Proto` headers. The client Nginx proxies `/api` to the backend on the internal network.

## Local development

Start MySQL with `docker compose up -d mysql`, configure `server/.env` with a local `DATABASE_URL`, `JWT_SECRET` (32 or more characters), `FRONTEND_URL=http://localhost:5173`, `NODE_ENV=development`, then from `server/` run `npx prisma migrate deploy`, `npx prisma generate`, `npm run build`, and `npm run dev`. From `client/`, run `npm run dev`; set `VITE_API_URL=http://localhost:5000/api` in `client/.env.local` if the Vite dev server should call Express directly. Create an admin with `npm run create-admin` after exporting `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` in that shell.

## API

- `POST /api/auth/register`: `{ name, email, password, confirmPassword }`; creates a USER account.
- `POST /api/auth/login`: `{ email, password }`; returns a safe user object and sets the HTTP-only session cookie.
- `POST /api/auth/logout`: clears the session cookie.
- `GET /api/auth/me`: returns the authenticated safe user.
- `PATCH /api/auth/profile`: `{ name, email }`.
- `PATCH /api/auth/change-password`: `{ currentPassword, newPassword, confirmPassword }`; clears the current session.
- `GET /api/my/schedule`, `GET /api/my/leaves`, `POST /api/my/leaves`, and `GET /api/my/preferences`: personal endpoints scoped to the employee linked to the authenticated account. Leave requests are created as `PENDING`.
- `GET /api/admin/users` and `PATCH /api/admin/users/:id/employee`: administrator account listing and employee linking. Pass `{ "employeeId": "..." }`, or `null` to unlink. The database enforces one user per employee.

All existing employee, organization, scheduling configuration, and roster APIs require ADMIN. A USER must be linked to an employee record before using personal scheduling routes. The account-to-employee link is managed by an administrator; the client cannot set it during registration or profile edits.

Cookies use `SameSite=Lax`, `HttpOnly`, a seven-day default lifetime, and `Secure` when `NODE_ENV=production`. CORS is restricted to `FRONTEND_URL`; state-changing auth and personal routes validate the request origin where browsers provide it. Login and registration are rate limited.

## Docker Hub build and EC2 deployment

The Compose `client` and `server` services each have both an `image` and a `build` entry. Local development can build them from source; push and deployment use these image names:

- `YOUR_DOCKERHUB_USERNAME/smart-roster-client:<tag>`
- `YOUR_DOCKERHUB_USERNAME/smart-roster-server:<tag>`

From the repository root, choose your Docker Hub username and release tag, then build and push:

```sh
export DOCKERHUB_USERNAME=your_actual_dockerhub_username
export IMAGE_TAG=1.0.0
docker login
docker compose build client server
docker compose push client server
```

For EC2, copy only `docker-compose.yml` (and the ignored production `.env` with the existing DB credentials, JWT secret, `DOCKERHUB_USERNAME`, `IMAGE_TAG`, `FRONTEND_URL`, and any desired `WEB_PORT`) to the deployment directory. No project source, Dockerfiles, or scheduler files are needed there. On the instance, authenticate with `docker login`, then pull and start the already-built application images:

```sh
export DOCKERHUB_USERNAME=your_actual_dockerhub_username
export IMAGE_TAG=1.0.0
docker compose pull client server
docker compose up -d --no-build --pull never
docker compose ps
docker compose logs --tail=100 server client
```

The pull and push commands explicitly target only `client` and `server`; the MySQL image remains `mysql:8.4` and is never published. Keep the existing MySQL service environment, volume, and port settings when updating production Compose. The Compose server command runs `prisma migrate deploy` before Express starts. The server image contains the Prisma schema and migrations, generated client output, and the installed Python scheduler virtual environment. Client Nginx continues proxying `/api` to the Compose `server` service.

To deploy a later release, repeat the build and push commands with a new `IMAGE_TAG`, update that tag in the EC2 `.env`, then run `docker compose pull client server` and `docker compose up -d --no-build --pull never`.

## Migration and deployment

The migration `20261217120000_user_authentication` adds the User table and an optional unique employee foreign key with `ON DELETE SET NULL`; it does not modify existing employee or roster records. For a manual production update, back up MySQL and run `npx prisma migrate deploy` from the server image/container using the production `DATABASE_URL`. Do not use `migrate reset` or `db push` for deployment.

On EC2, update the checkout, configure its ignored `.env` with production secrets and HTTPS `FRONTEND_URL`, then run `docker compose up --build -d`. Review `docker compose logs server` for the migration result. The existing external HTTPS proxy should route the app hostname to the client container port. Set `WEB_PORT` to the internal port expected by that proxy. No production HTTPS verification was possible from this workspace.
