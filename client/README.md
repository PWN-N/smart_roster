
# Smart Roster Management System

A workforce planning and roster management application for organizing employees across brands, processes, and pods, configuring operating calendars, and generating schedules with a Python-based constraint solver.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white" alt="MySQL" />
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/AWS-EC2-232F3E?logo=amazonaws&logoColor=white" alt="AWS EC2" />
</p>

## Live Demo

- **Application:** [Smart Roster](https://3.108.114.206.nip.io)
- **GitHub Repository:** [PWN-N/smart_roster](https://github.com/PWN-N/smart_roster)

> The deployed application is intended for assessment and demonstration. Use test data only; do not upload real employee or confidential organizational information without an appropriate production security and privacy review.

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [System Architecture](#system-architecture)
5. [Project Structure](#project-structure)
6. [Database Design](#database-design)
7. [Authentication and Authorization](#authentication-and-authorization)
8. [Prerequisites](#prerequisites)
9. [Installation and Setup](#installation-and-setup)
10. [Docker Deployment](#docker-deployment)
11. [Environment Variables](#environment-variables)
12. [Database Migrations](#database-migrations)
13. [Administrator Account Setup](#administrator-account-setup)
14. [API Overview](#api-overview)
15. [Testing](#testing)
16. [AWS Deployment](#aws-deployment)
17. [Troubleshooting](#troubleshooting)
18. [Security Considerations](#security-considerations)
19. [Future Improvements](#future-improvements)
20. [Author](#author)

---

## Overview

Smart Roster is a workforce planning and roster management platform designed to simplify employee allocation, monthly roster generation, and operational planning across multiple brands, processes, and teams.

Organizations often deal with complex scheduling requirements, including:

- Employee availability
- Weekly offs
- Planned leaves
- Public holidays
- Process-specific working calendars
- Minimum staffing requirements
- Employee scheduling preferences
- Workload restrictions

Managing these constraints manually can lead to scheduling conflicts, insufficient workforce coverage, and operational inefficiencies.

Smart Roster addresses these challenges through a centralized management platform that combines a web-based interface, REST API, relational database, and constraint-based scheduling engine.

The scheduling engine uses **Google OR-Tools CP-SAT** to model workforce constraints and generate schedules.

### Project Objectives

- Centralize employee, brand, process, and pod management.
- Automate monthly workforce roster generation.
- Support brand-specific and process-specific working calendars.
- Account for employee availability, leaves, weekly offs, and comp-offs.
- Configure minimum staffing requirements.
- Detect scheduling conflicts and workforce coverage gaps.
- Support roster review and publishing workflows.
- Provide visibility into workforce allocation.

---

## Features

### 1. Employee Management

Centralized employee management with support for:

- Employee creation and updates.
- Employee codes and contact information.
- Active and inactive employee statuses.
- Pod membership and pod leadership.
- Employee-to-brand and process assignments.

### 2. Brand and Process Management

Manage multiple client brands and their operational processes.

- Create and maintain brands.
- Configure operational processes.
- Assign employees to brands and processes.
- Support employees working across multiple assignments.
- Manage active and inactive records.

### 3. Pod Management

Organize employees into operational pods.

- Create and maintain pods.
- Assign pod leads.
- Manage pod membership.
- Track workforce allocation across pods.

### 4. Operating Calendar Configuration

Different brands and processes can follow different operating calendars.

Supported configurations include:

- Weekday operating rules.
- Seven-day operations.
- Public holiday rules.
- Process-specific working calendars.
- Date-specific calendar exceptions.
- Minimum staffing requirements.

### 5. Employee Availability Management

The system maintains employee availability information.

- Planned leave records.
- Leave types and approval statuses.
- Weekly-off schedules.
- Effective dates for weekly offs.
- Comp-off records and status.
- Employee scheduling preferences.

### 6. Automated Roster Generation

The application integrates a Python scheduling component with Google OR-Tools CP-SAT.

The scheduling process considers:

- Employee assignments.
- Employee availability.
- Weekly offs.
- Approved leaves.
- Comp-off records.
- Brand and process operating calendars.
- Minimum staffing requirements.
- Scheduling rules.
- Employee preferences.

The objective is to generate a feasible schedule that satisfies mandatory operational constraints while considering configured preferences.

### 7. Scheduling Rules

Scheduling rules can be configured at different organizational levels:

- Company
- Pod
- Brand
- Process

Supported rule fields include:

- Maximum consecutive working days.
- Maximum assignments per week.
- Maximum assignments per day.
- Minimum days off per week.
- Preference handling.
- Preference override configuration.

### 8. Conflict Detection

The system maintains roster conflict information, including:

- Conflict code.
- Conflict description.
- Conflict severity.
- Associated employee.
- Associated assignment.
- Conflict date.
- Resolution status.

Conflicts can be reviewed instead of silently treating an invalid schedule as valid.

### 9. Roster Management

The roster management workflow supports:

- Monthly roster generation.
- Roster versioning.
- Draft rosters.
- Generated rosters.
- Published rosters.
- Archived rosters.
- Generated and manual roster entries.
- Conflict review.

### 10. Authentication and User Management

The application includes an authentication and authorization system.

- User registration.
- Login and logout.
- JWT-based authentication.
- HTTP-only authentication cookies.
- Password hashing with bcrypt.
- Profile management.
- Password change functionality.
- Role-based authorization.
- Admin user management.
- Employee account linking.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| TypeScript | Static typing and maintainability |
| Vite 8 | Frontend development and build tooling |
| React Router | Client-side routing |
| Axios | HTTP communication |
| Lucide React | Icon library |
| Nginx | Production static hosting and API reverse proxy |

### Backend

| Technology | Purpose |
|---|---|
| Node.js 22 | JavaScript runtime |
| Express 5 | REST API framework |
| TypeScript | Backend type safety |
| Prisma 7 | ORM and database access |
| Zod | Request validation |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT authentication |
| express-rate-limit | Request rate limiting |

### Scheduling Engine

| Technology | Purpose |
|---|---|
| Python 3.12 | Scheduling component |
| Google OR-Tools | Constraint programming |
| CP-SAT Solver | Scheduling optimization |

### Database and Infrastructure

| Technology | Purpose |
|---|---|
| MySQL 8.4 | Relational database |
| Docker | Application containerization |
| Docker Compose | Multi-container orchestration |
| AWS EC2 | Cloud hosting |
| Caddy | HTTPS termination and reverse proxy |
| Nginx | Frontend hosting and API routing |

---

## System Architecture

The application follows a modular architecture that separates the frontend, backend business logic, database, and scheduling component.

### High-Level Architecture

```mermaid
flowchart TD
    A[User / Operations Manager] --> B[React + TypeScript Frontend]

    B --> C[Caddy Reverse Proxy]
    C --> D[Nginx Frontend Container]

    D --> E[Node.js + Express Backend]

    E --> F[Authentication and Authorization]
    E --> G[Prisma ORM]
    E --> H[Python Scheduler]

    G --> I[(MySQL Database)]

    H --> J[Google OR-Tools CP-SAT]
    J --> H
    H --> E

    K[AWS EC2] --> C
    K --> D
    K --> E
    K --> I
```

### Architecture Components

| Component | Responsibility |
|---|---|
| React Frontend | User interface and roster visualization |
| Nginx | Static frontend hosting and API reverse proxy |
| Express Backend | REST API, business logic, and validation |
| Authentication Middleware | User authentication and role authorization |
| Prisma ORM | Database access and migrations |
| MySQL | Persistent application data |
| Python Scheduler | Scheduling problem preparation and execution |
| Google OR-Tools | Constraint-based optimization |
| Docker | Containerization |
| Docker Compose | Service orchestration |
| AWS EC2 | Cloud infrastructure |
| Caddy | HTTPS termination and reverse proxy |

### Application Workflow

1. The administrator configures employees, brands, processes, pods, and assignments.
2. Operating calendars and staffing requirements are configured.
3. Employee availability and scheduling preferences are recorded.
4. The backend prepares scheduling input.
5. The Python scheduling component processes the scheduling problem.
6. Google OR-Tools evaluates the configured constraints.
7. The scheduling result is returned to the backend.
8. The backend stores roster information and conflict records.
9. The frontend displays roster information for review.

---

## Project Structure

```text
smart_roster/
│
├── client/                         # React frontend
│   ├── public/                     # Static public assets
│   ├── src/
│   │   ├── api/                    # API integration
│   │   ├── components/             # Reusable UI components
│   │   ├── pages/                  # Application pages
│   │   └── ...                     # Hooks, types, styles, app entry points
│   ├── Dockerfile
│   ├── nginx.conf                  # Nginx configuration
│   ├── package.json
│   └── package-lock.json
│
├── server/                         # Node.js backend
│   ├── prisma/
│   │   ├── migrations/             # Database migrations
│   │   └── schema.prisma           # Prisma database schema
│   │
│   ├── src/
│   │   ├── config/                 # Application configuration
│   │   ├── controllers/            # Request controllers
│   │   ├── middleware/             # Authentication middleware
│   │   ├── routes/                 # REST API routes
│   │   ├── scripts/                # Administrative scripts
│   │   ├── services/               # Business logic
│   │   └── ...                     # Validators and other modules
│   │
│   ├── prisma7.config.ts
│   ├── Dockerfile
│   ├── package.json
│   └── package-lock.json
│
├── scheduler/                      # Python scheduling component
│   ├── main.py                     # Scheduler entry point
│   ├── models.py                   # Scheduling data models
│   ├── solver.py                   # OR-Tools scheduling logic
│   └── requirements.txt
│
├── docker-compose.yml              # Docker service configuration
├── .env.example                    # Environment variable template
├── .gitignore
└── README.md
```

---

## Database Design

The application uses MySQL as its relational database, with Prisma ORM managing database models, relationships, and migrations.

### Core Data Entities

| Entity | Description |
|---|---|
| User | Authentication identity, role, and employee link |
| Employee | Employee information and status |
| Brand | Client brand information |
| Process | Operational process definitions |
| Pod | Workforce grouping and pod leadership |
| EmployeeAssignment | Employee-to-brand and process allocation |
| OperatingCalendar | Brand and process working calendars |
| OperatingDayRule | Weekday operating rules and minimum staffing |
| Holiday | Holiday information |
| CalendarException | Date-specific calendar overrides |
| Leave | Employee leave information |
| WeeklyOff | Employee weekly-off configuration |
| CompOff | Compensatory off records |
| EmployeePreference | Employee scheduling preferences |
| SchedulingRule | Configurable scheduling constraints |
| Roster | Monthly roster and version information |
| RosterEntry | Employee schedule assignments |
| RosterConflict | Identified scheduling conflicts |

### Database Relationships

- An employee can belong to a pod.
- A pod can contain multiple employees.
- An employee can have multiple assignments.
- An assignment connects an employee to a brand and process.
- A brand and process combination can have an operating calendar.
- An operating calendar can contain weekday rules and date exceptions.
- Employees can have leave, weekly-off, comp-off, and preference records.
- A roster contains multiple roster entries and conflict records.
- A user can optionally be linked to an employee record.

---

## Authentication and Authorization

The application uses JWT-based authentication and role-based access control.

### User Roles

| Role | Access |
|---|---|
| USER | Authenticated personal functionality for the linked employee, subject to implemented routes |
| ADMIN | User administration, workforce configuration, and roster management |

### Authentication Flow

1. A user registers with their name, email, and password.
2. The backend validates the registration data.
3. The password is hashed using bcrypt.
4. The account is created with the default `USER` role.
5. The user logs in using email and password.
6. The backend validates the credentials.
7. A JWT is issued in an HTTP-only cookie.
8. Protected API routes validate the authentication cookie.
9. Authorization middleware checks the user's role before allowing access.

### Security Features

- Password hashing using bcrypt.
- JWT-based authentication.
- HTTP-only authentication cookies.
- Login and registration rate limiting.
- Role-based authorization.
- Input validation using Zod.
- Password change verification.
- Protected administrative endpoints.

### Main Authentication Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register a new user |
| `/api/auth/login` | POST | Authenticate a user |
| `/api/auth/logout` | POST | Sign out |
| `/api/auth/me` | GET | Get current authenticated user |
| `/api/auth/profile` | PATCH | Update user profile |
| `/api/auth/change-password` | PATCH | Change account password |

---

## Prerequisites

For Docker-based development:

- Git
- Docker Engine
- Docker Compose

For running services directly on your machine:

- Node.js 22
- npm
- Python 3.12
- MySQL 8.4

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/PWN-N/smart_roster.git

cd smart_roster
```

### 2. Configure Environment Variables

Create the environment file:

```bash
cp .env.example .env
```

Generate a secure JWT secret:

```bash
openssl rand -hex 32
```

Configure the root `.env` file:

```env
MYSQL_ROOT_PASSWORD=your_mysql_root_password
MYSQL_DATABASE=smart_roster
MYSQL_USER=roster_user
MYSQL_PASSWORD=your_database_password

JWT_SECRET=your_generated_jwt_secret
JWT_EXPIRES_IN=7d
AUTH_COOKIE_NAME=smart_roster_session

FRONTEND_URL=http://localhost:8080
WEB_PORT=8080
IMAGE_TAG=latest
```

Replace the example values with your own credentials.

Secure the environment file:

```bash
chmod 600 .env
```

**Important:** Never commit `.env` or expose production secrets in GitHub.

### 3. Start MySQL

Using Docker Compose:

```bash
docker compose up -d mysql
```

### 4. Install Backend Dependencies

```bash
cd server

npm ci
```

### 5. Generate Prisma Client and Apply Migrations

```bash
npx prisma generate

npx prisma migrate deploy
```

### 6. Start Backend

```bash
npm run dev
```

The backend normally runs at:

```text
http://localhost:5000
```

### 7. Install Python Scheduler Dependencies

Open another terminal:

```bash
cd scheduler

python3.12 -m venv .venv

source .venv/bin/activate

pip install -r requirements.txt
```

### 8. Install Frontend Dependencies

Open another terminal:

```bash
cd client

npm ci
```

### 9. Start Frontend

```bash
npm run dev
```

The Vite development server normally runs at:

```text
http://localhost:5173
```

For local development, ensure the frontend API configuration or Vite proxy points to the local backend at `http://localhost:5000`.

---

## Docker Deployment

The project uses Docker Compose to manage the application services.

### Docker Services

| Service | Responsibility |
|---|---|
| mysql | MySQL database |
| server | Node.js and Express backend |
| client | Nginx-hosted React frontend |

The Python scheduler runtime and its dependencies are packaged with the backend image.

### Build and Start

From the project root:

```bash
docker compose up -d --build
```

### Check Containers

```bash
docker compose ps
```

### View Logs

All services:

```bash
docker compose logs -f
```

Backend:

```bash
docker compose logs -f server
```

Frontend:

```bash
docker compose logs -f client
```

Database:

```bash
docker compose logs -f mysql
```

### Stop Containers

```bash
docker compose down
```

This retains the named MySQL volume.

**Warning:** Avoid `docker compose down -v` if you need to preserve database records.

---

## Environment Variables

The root Docker Compose configuration uses the following environment variables.

| Variable | Required | Description |
|---|---|---|
| MYSQL_ROOT_PASSWORD | Yes | MySQL root password |
| MYSQL_DATABASE | No | Database name; defaults to `smart_roster` |
| MYSQL_USER | Yes | Application database user |
| MYSQL_PASSWORD | Yes | Application database password |
| JWT_SECRET | Yes | JWT signing secret, at least 32 characters |
| JWT_EXPIRES_IN | No | JWT lifetime; defaults to `7d` |
| AUTH_COOKIE_NAME | No | Authentication cookie name |
| FRONTEND_URL | No | Allowed frontend origin |
| WEB_PORT | No | Frontend host port; defaults to `8080` |
| IMAGE_TAG | No | Docker image tag |

The backend Docker image sets:

```env
PYTHON_EXECUTABLE=/opt/scheduler-venv/bin/python
```

### Admin Bootstrap Variables

The administrator bootstrap script accepts:

| Variable | Description |
|---|---|
| ADMIN_BOOTSTRAP_EMAIL | Administrator email |
| ADMIN_BOOTSTRAP_PASSWORD | Initial password, at least 12 characters |
| ADMIN_BOOTSTRAP_NAME | Administrator display name |

Never expose server-side secrets through `VITE_` variables. Vite variables are bundled into browser-delivered assets.

---

## Database Migrations

Prisma migrations are stored in:

```text
server/prisma/migrations/
```

Check migration status:

```bash
docker compose exec server npx prisma migrate status
```

Apply pending migrations:

```bash
docker compose exec server npx prisma migrate deploy
```

For local development, create a migration using:

```bash
cd server

npx prisma migrate dev --name migration_name
```

**Important:** Do not run `prisma migrate reset` against a production database. Back up the database before production schema changes.

---

## Administrator Account Setup

New registrations receive the `USER` role by default.

To create or reset an administrator account, use the repository's `create-admin` script.

For Docker Compose:

```bash
read -r -p "Admin email: " ADMIN_BOOTSTRAP_EMAIL

read -r -s -p "Admin password (at least 12 characters): " ADMIN_BOOTSTRAP_PASSWORD

echo

export ADMIN_BOOTSTRAP_EMAIL
export ADMIN_BOOTSTRAP_PASSWORD

export ADMIN_BOOTSTRAP_NAME="Smart Roster Administrator"

docker compose run --rm \
  -e ADMIN_BOOTSTRAP_EMAIL \
  -e ADMIN_BOOTSTRAP_PASSWORD \
  -e ADMIN_BOOTSTRAP_NAME \
  server node dist/scripts/createAdmin.js

unset ADMIN_BOOTSTRAP_EMAIL
unset ADMIN_BOOTSTRAP_PASSWORD
unset ADMIN_BOOTSTRAP_NAME
```

The script:

- Creates the administrator account if it does not exist.
- Promotes an existing account to `ADMIN`.
- Activates the account.
- Updates the password to the supplied bootstrap password.

**Important:** Running this script for an existing email changes that account's password. Use it carefully.

---

## API Overview

All REST APIs are served under the `/api` prefix.

| Route Prefix | Responsibility | Access |
|---|---|---|
| `/api/health` | Health endpoint | Public |
| `/api/auth` | Authentication and profile management | Depends on endpoint |
| `/api/my` | Personal employee functionality | Authenticated user |
| `/api/admin/users` | User administration | Admin |
| `/api/employees` | Employee management | Admin |
| `/api/brands` | Brand management | Admin |
| `/api/processes` | Process management | Admin |
| `/api/pods` | Pod management | Admin |
| `/api/assignments` | Employee assignments | Admin |
| `/api/operating-calendars` | Operating calendar configuration | Admin |
| `/api/leaves` | Leave administration | Admin |
| `/api/weekly-offs` | Weekly-off administration | Admin |
| `/api/comp-offs` | Comp-off administration | Admin |
| `/api/scheduling-rules` | Scheduling rules | Admin |
| `/api/employee-preferences` | Employee preferences | Admin |
| `/api/rosters` | Roster operations | Admin |

For exact request methods, payloads, parameters, and response formats, refer to the route files in `server/src/routes`.

---

## Testing

### Frontend

```bash
cd client

npm ci

npm run lint

npm run build
```

### Backend

```bash
cd server

npm ci

npm test
```

The configured backend test script builds TypeScript and runs the authentication route test file.

### Deployment Verification

```bash
docker compose ps

docker compose logs --tail=100 server

docker compose logs --tail=100 client

docker compose exec server npx prisma migrate status
```

An unauthenticated request to `/api/auth/me` should return `401 Unauthorized` when no valid session cookie is provided.

---

## AWS Deployment

The application is deployed on AWS EC2 using Docker-based service orchestration.

### Deployment Architecture

```mermaid
flowchart TD
    A[Public Internet] --> B[HTTPS :443]
    B --> C[Caddy Reverse Proxy]
    C --> D[Frontend Nginx :8080]
    D --> E[React Application]
    D --> F[API Requests]
    F --> G[Express Backend :5000]
    G --> H[Python Scheduler]
    G --> I[(MySQL Database)]
```

### Deployment Components

| Component | Deployment |
|---|---|
| Cloud Provider | AWS |
| Compute | EC2 |
| Containerization | Docker |
| Orchestration | Docker Compose |
| Frontend | Nginx |
| Backend | Node.js and Express |
| Database | MySQL |
| HTTPS | Caddy |
| Public URL | nip.io hostname |

### Production Application

[https://3.108.114.206.nip.io](https://3.108.114.206.nip.io)

### Deployment Workflow

1. Configure the EC2 instance.
2. Install Docker and Docker Compose.
3. Configure production environment variables.
4. Generate a separate production JWT secret.
5. Configure persistent MySQL storage.
6. Pull the required Docker images.
7. Back up the database.
8. Apply Prisma migrations.
9. Start application services.
10. Verify frontend, backend, database, and HTTPS connectivity.

### Pull Updated Images

For the root Compose configuration:

```bash
docker compose pull server client

docker compose up -d --no-build server client

docker compose ps
```

The production EC2 Compose configuration may use different service names. Check them using:

```bash
docker compose config --services
```

Use the actual service names defined on the EC2 host.

### Database Backup

Before production migrations or major updates:

```bash
mkdir -p ~/mysql-backups

docker compose exec -T mysql sh -c \
  'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers smart_roster' \
  > ~/mysql-backups/smart_roster_$(date +%F_%H%M%S).sql
```

Verify that the backup file exists and is non-empty before proceeding.

---

## Troubleshooting

### Backend exits with JWT configuration error

The backend requires a JWT secret of at least 32 characters.

Check its length without exposing the value:

```bash
awk -F= '/^JWT_SECRET=/ {
  print "JWT_SECRET length:", length($2)
}' .env
```

Check whether Docker passed the variable:

```bash
docker inspect smart-roster-backend \
  --format '{{range .Config.Env}}{{println .}}{{end}}' \
  | grep '^JWT_SECRET=' \
  | sed 's/=.*/=SET/'
```

If missing, verify that the Compose backend service passes the variable through its environment configuration.

### Frontend returns 502 Bad Gateway

A 502 can occur when the backend is not running or cannot be resolved on the Docker network.

Check:

```bash
docker compose ps

docker compose logs --tail=100 server
```

Test backend connectivity from the frontend container:

```bash
docker compose exec client sh -c \
  'wget -S -O- http://server:5000/api/health'
```

The local Nginx configuration expects the backend service name `server`. If production uses `backend`, the production Nginx upstream must match that name.

### Database connection errors

Check database health:

```bash
docker compose ps

docker compose logs --tail=100 mysql

docker compose logs --tail=100 server
```

Verify that the database credentials and backend `DATABASE_URL` match.

Do not print passwords when diagnosing.

### Prisma migration errors

Check:

```bash
docker compose exec server npx prisma migrate status
```

Do not delete the MySQL volume as a troubleshooting shortcut.

### Port already in use

Change `WEB_PORT` in the root `.env` file and recreate the frontend:

```bash
docker compose up -d --force-recreate client
```

### Prisma Client errors

From the server directory:

```bash
cd server

npx prisma generate

npm run build
```

Rebuild the backend Docker image after changing Prisma schema, migrations, or backend build inputs.

---

## Security Considerations

- Use unique and strong database passwords.
- Generate a high-entropy JWT secret.
- Keep `.env` out of version control.
- Use different JWT secrets for local development and production.
- Do not expose MySQL or backend ports publicly without a specific secured requirement.
- Use HTTPS for external communication.
- Do not grant administrator privileges to public registrations.
- Use the administrator bootstrap script carefully.
- Validate API requests.
- Enforce role checks on protected endpoints.
- Back up MySQL before production migrations.
- Maintain a tested database recovery procedure.
- Use dedicated reviewer accounts when sharing the application.
- Treat the assessment deployment as a demonstration environment until production security and operational requirements have been reviewed.

---

## Future Improvements

Potential improvements include:

- More comprehensive integration and end-to-end tests.
- Improved scheduling fairness and workload balancing.
- More detailed explanations of infeasible schedules.
- Cross-month scheduling validation.
- Advanced workforce analytics.
- CSV and Excel roster exports.
- Audit logs for administrative changes.
- Automated notifications for roster changes.
- Monitoring and alerting.
- Automated backup verification and recovery testing.

---

## Author

**Pawan Nanaware**

- GitHub: [PWN-N](https://github.com/PWN-N)
- LinkedIn: [Pawan Nanaware](https://www.linkedin.com/in/pawan-nanaware-82a672313/)

## License

This project was developed as part of the DataStraw Technologies assignment. No separate open-source license is specified in this repository.
