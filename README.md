# 🚀 Smart Roster Management System

<p align="center">
  **Intelligent Workforce Scheduling & Roster Management Platform**
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" />
  <img src="https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=amazonaws&logoColor=white" />
</p>

---

## 🌐 Live Application

| Resource | Link |
|---|---|
| Live Application | [Smart Roster Management System](https://3.108.114.206.nip.io) |
---

## 📌 Overview

The **Smart Roster Management System** is a workforce scheduling and roster management platform designed to simplify employee allocation, monthly roster generation, and operational planning across multiple brands, processes, and teams.

Organizations managing customer support and operational processes often deal with complex scheduling requirements, including employee availability, weekly offs, planned leaves, public holidays, process-specific working calendars, and minimum staffing requirements.

Managing these constraints manually can result in scheduling conflicts, insufficient workforce coverage, and operational inefficiencies.

Smart Roster addresses these challenges through a centralized management platform that combines a web-based interface, a Node.js backend, a relational database, and an optimization-based scheduling engine.

The scheduling engine uses **Google OR-Tools CP-SAT** to model workforce constraints and generate optimized employee schedules.

### 🎯 Project Objectives

- Centralize employee, brand, process, and pod management.
- Automate monthly workforce roster generation.
- Support brand-specific and process-specific working calendars.
- Account for employee availability, leaves, weekly offs, and comp-offs.
- Detect scheduling conflicts and workforce coverage gaps.
- Allow roster modifications and validation.
- Provide visibility into workforce allocation at multiple organizational levels.

---

## 🏗️ System Architecture

The application follows a modular architecture that separates the frontend, backend business logic, database, and scheduling engine.

```mermaid
flowchart TD
    A[User / Operations Manager] --> B[React + TypeScript Frontend]
    B --> C[Nginx Reverse Proxy]
    C --> D[Node.js + Express Backend]

    D --> E[Prisma ORM]
    E --> F[(MySQL Database)]

    D --> G[Python Scheduler Service]
    G --> H[Google OR-Tools CP-SAT]

    H --> G
    G --> D
    D --> E

    I[AWS EC2] --> C
    I --> D
    I --> F
```

### Architecture Components

| Component | Responsibility |
|---|---|
| Frontend | Workforce management interface and roster visualization |
| Nginx | Static frontend hosting and API reverse proxy |
| Backend | REST API, business logic, validation, and application workflows |
| Prisma ORM | Database access and schema management |
| MySQL | Persistent application data storage |
| Python Scheduler | Scheduling problem preparation and execution |
| Google OR-Tools | Constraint-based workforce optimization |
| Docker | Containerization and service deployment |
| AWS EC2 | Application hosting |
| Caddy | HTTPS termination and reverse proxy |

### Application Workflow

1. The operations manager configures employees, brands, processes, pods, and assignments.
2. The backend retrieves employee availability and operational requirements.
3. Scheduling data is prepared for the Python scheduling service.
4. Google OR-Tools evaluates the scheduling constraints.
5. The generated schedule is returned to the backend.
6. The backend stores roster information and performs conflict validation.
7. The frontend displays the resulting schedules and operational information.

---

## ⚙️ Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | Component-based user interface |
| TypeScript | Type safety and maintainability |
| Vite | Frontend development and build tooling |
| Nginx | Production frontend hosting and API proxying |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API and backend application |
| TypeScript | Backend type safety |
| Prisma ORM | Database queries and schema management |
| Zod | Request validation |

### Scheduling Engine

| Technology | Purpose |
|---|---|
| Python | Scheduling service implementation |
| Google OR-Tools | Constraint programming and optimization |
| CP-SAT Solver | Workforce scheduling problem solving |

### Database & Infrastructure

| Technology | Purpose |
|---|---|
| MySQL 8.4 | Relational database |
| Docker | Application containerization |
| Docker Compose | Multi-container orchestration |
| AWS EC2 | Cloud infrastructure |
| Caddy | HTTPS and reverse proxy |
| Nginx | Frontend serving and internal API routing |

---

## ✨ Core Features

### 1. 👥 Employee Management

Centralized employee management with support for:

- Employee creation and updates.
- Employee codes and contact information.
- Active and inactive employee statuses.
- Pod membership and pod leadership.
- Employee-to-brand and process assignments.

### 2. 🏢 Brand & Process Management

Manage multiple client brands and their operational processes.

- Create and maintain brands.
- Configure operational processes.
- Assign employees to brands and processes.
- Support employees working across multiple assignments.
- Manage active and inactive records.

### 3. 👨‍💼 Pod Management

Organize employees into operational pods.

- Create and maintain pods.
- Assign pod leads.
- Manage pod membership.
- Track workforce allocation across pods.

### 4. 📅 Working Calendar Configuration

Different brands and processes can follow different operating calendars.

Supported scheduling configurations include:

- Seven-day operations, including Sundays and public holidays.
- Operations with public holidays off.
- Operations with both Sundays and public holidays off.
- Process-specific working calendars.
- Date-specific calendar exceptions.
- Minimum staffing requirements.

### 5. ⚡ Automated Roster Generation

The application integrates a Python scheduling engine with Google OR-Tools CP-SAT.

The scheduling process considers:

- Employee assignments.
- Employee availability.
- Weekly offs.
- Approved leaves.
- Comp-off records.
- Brand and process operating calendars.
- Minimum staffing requirements.
- Employee scheduling preferences.
- Workload constraints.

The objective is to generate a roster that satisfies mandatory operational requirements while considering configurable preferences.

### 6. ⚖️ Conflict Detection & Validation

The system identifies potential scheduling problems, including:

- Insufficient employee coverage.
- Employees unavailable on required working days.
- Scheduling conflicts.
- Weekly-off and leave-related coverage gaps.
- Violations of configured scheduling constraints.

Conflicts are surfaced for review instead of silently treating an invalid schedule as a valid one.

### 7. 🔄 Roster Management

The roster management workflow supports:

- Monthly roster generation.
- Roster version management.
- Manual roster modifications.
- Conflict review and validation.
- Roster repair workflows.
- Publishing and archiving workflows.

### 8. 📊 Workforce Dashboard

A centralized dashboard provides operational visibility into:

- Employee information.
- Brand and process information.
- Pod and assignment information.
- Roster information.
- Scheduling conflicts.
- Workforce operations.

---

## 🧠 Scheduling Engine

The scheduling engine is one of the central components of the application.

Instead of relying on simple sequential employee allocation, the system uses constraint programming to model workforce scheduling as an optimization problem.

### Constraint Categories

| Constraint | Description |
|---|---|
| Employee Availability | Employees should only be assigned when available. |
| Weekly Offs | Configured weekly offs must be respected. |
| Planned Leaves | Approved leaves must be considered during scheduling. |
| Public Holidays | Holiday rules depend on the brand and process calendar. |
| Minimum Coverage | Required workforce coverage must be maintained. |
| Workload Limits | Configured weekly and daily assignment limits must be considered. |
| Consecutive Workdays | Maximum consecutive working days can be configured. |
| Employee Preferences | Preferences can influence scheduling where enabled. |

### CP-SAT Scheduling Approach

The scheduler models assignment decisions using Boolean decision variables.

Conceptually:

\[
x_{e,d,a} =
\begin{cases}
1 & \text{if employee } e \text{ is assigned to } a \text{ on day } d \\
0 & \text{otherwise}
\end{cases}
\]

The solver evaluates the configured constraints and searches for a feasible schedule.

Mandatory constraints determine whether a schedule is valid. Preferences can be represented as optimization objectives rather than mandatory requirements.

The solver may report infeasibility when the available workforce cannot satisfy the configured requirements.

---

## 📂 Project Structure

The repository is organized into separate frontend, backend, and scheduling components.

```text
smart-roster/
│
├── client/                         # React frontend
│   ├── src/
│   │   ├── api/                    # API integration
│   │   ├── components/             # Reusable UI components
│   │   ├── pages/                  # Application pages
│   │   ├── ...
│   │   └── ...
│   ├── public/
│   ├── package.json
│   └── ...
│
├── server/                         # Node.js backend
│   ├── prisma/
│   │   ├── migrations/             # Database migrations
│   │   ├── seed.ts                 # Sample data seeding
│   │   └── schema.prisma           # Database schema
│   │
│   ├── src/
│   │   ├── controllers/            # Request controllers
│   │   ├── services/               # Business logic
│   │   ├── routes/                 # API routes
│   │   ├── middleware/              # Middleware
│   │   ├── validators/              # Request validation
│   │   └── ...
│   │
│   ├── prisma7.config.ts
│   ├── package.json
│   └── ...
│
├── scheduler/                      # Python scheduling engine
│   ├── main.py                     # Scheduler entry point
│   ├── solver.py                   # Scheduling logic
│   ├── models.py                   # Scheduler data models
│   └── ...
│
├── docker-compose.yml              # Container orchestration
├── .env.example                    # Environment template
├── .gitignore
└── README.md
```

*Note: This tree describes the major project areas. Individual files and additional folders may vary with the current repository version.*

---

## 🗄️ Database Design

The application uses MySQL as its relational database, with Prisma ORM managing database models, relationships, and migrations.

### Core Data Entities

| Entity | Description |
|---|---|
| Employee | Employee information and status |
| Brand | Client brand information |
| Process | Operational process definitions |
| Pod | Workforce grouping and pod leadership |
| Employee Assignment | Employee-to-brand and process allocation |
| Operating Calendar | Brand and process working calendars |
| Leave | Employee leave information |
| Weekly Off | Configured employee weekly offs |
| Comp-Off | Compensatory off records |
| Employee Preference | Scheduling preferences |
| Scheduling Rule | Configurable workload and scheduling constraints |
| Roster | Monthly roster versions |
| Roster Entry | Employee schedule assignments |
| Roster Conflict | Identified scheduling conflicts |

### Database Migrations

Prisma migrations are used to manage database schema changes.

```bash
npx prisma migrate deploy
```

For local development, create a migration using:

```bash
npx prisma migrate dev --name migration_name
```

---

## 🔌 Backend API

The Express backend exposes REST APIs for the frontend and application workflows.

The API modules cover the following functional areas:

| API Module | Responsibility |
|---|---|
| Employees | Employee CRUD operations |
| Brands | Brand management |
| Processes | Process management |
| Pods | Pod management and employee assignments |
| Assignments | Employee resource allocation |
| Leaves | Leave management |
| Weekly Offs | Weekly-off management |
| Comp-Offs | Comp-off management |
| Calendars | Operating calendar configuration |
| Scheduling Rules | Scheduling constraint configuration |
| Rosters | Generation and roster management |
| Conflicts | Scheduling conflict review |

**API base path:** `/api`

For exact endpoint paths, request parameters, and response formats, refer to the backend route definitions and controllers in `server/src`.

---

## 🚀 Getting Started

Follow these steps to run the project locally.

### Prerequisites

Install the following tools:

- Node.js 22 or compatible version.
- npm.
- Python 3.12.
- MySQL 8.4.
- Docker and Docker Compose (recommended).

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>

cd smart-roster
```

### 2. Configure Environment Variables

Create the environment configuration from the example file:

```bash
cp .env.example .env
```

Configure the database connection and application settings.

Example:

```env
NODE_ENV=development
PORT=5000

MYSQL_DATABASE=smart_roster
MYSQL_USER=roster_user
MYSQL_PASSWORD=replace_with_secure_password
MYSQL_ROOT_PASSWORD=replace_with_secure_root_password

DATABASE_URL=mysql://roster_user:replace_with_secure_password@localhost:3306/smart_roster
```

**Important:** Use your actual database credentials. Never commit `.env` or production secrets to GitHub.

### 3. Start MySQL

If using a local MySQL installation, create the database and configure the credentials.

Alternatively, use Docker Compose to start the database:

```bash
docker compose up -d mysql
```

### 4. Install Backend Dependencies

```bash
cd server

npm install
```

### 5. Apply Database Migrations

```bash
npx prisma migrate deploy
```

Generate the Prisma client if required by your local setup:

```bash
npx prisma generate
```

### 6. Start the Backend

Use the development script configured in `server/package.json`.

```bash
npm run dev
```

The backend runs on the configured application port, normally:

```text
http://localhost:5000
```

### 7. Install Frontend Dependencies

Open another terminal:

```bash
cd client

npm install
```

### 8. Start the Frontend

```bash
npm run dev
```

The Vite development server normally runs at:

```text
http://localhost:5173
```

### 9. Configure the Python Scheduler

Navigate to the scheduler directory:

```bash
cd scheduler
```

Create a virtual environment:

```bash
python3 -m venv .venv
```

Activate it:

**Linux / macOS**

```bash
source .venv/bin/activate
```

Install the scheduler dependencies:

```bash
pip install ortools
```

Install any additional dependencies listed in the scheduler's requirements file, if present.

The backend scheduler integration expects the Python environment and scheduler files to be available at the configured project paths.

---

## 🐳 Docker Deployment

The application uses Docker Compose to manage its containerized services.

### Services

| Service | Responsibility |
|---|---|
| MySQL | Persistent relational database |
| Backend | Express application |
| Frontend | Nginx-hosted React application |

The Python scheduler is packaged with or made available to the backend according to the backend image configuration.

### Start Services

```bash
docker compose up -d
```

### Check Container Status

```bash
docker compose ps
```

### View Logs

```bash
docker compose logs -f
```

Backend logs:

```bash
docker compose logs -f backend
```

Frontend logs:

```bash
docker compose logs -f frontend
```

Database logs:

```bash
docker compose logs -f mysql
```

### Stop Services

```bash
docker compose down
```

This stops and removes the Compose containers and network. The named MySQL volume is retained unless explicitly removed.

**Warning:** Avoid `docker compose down -v` when you need to preserve application database records.

---

## ☁️ Cloud Deployment

The application is deployed on **AWS EC2** using Docker-based service orchestration.

### Deployment Architecture

```mermaid
flowchart TD
    A[Public Internet] --> B[HTTPS :443]
    B --> C[Caddy Reverse Proxy]
    C --> D[Frontend Nginx :8080]
    D --> E[React Application]
    D --> F[Internal API Requests]
    F --> G[Express Backend :5000]
    G --> H[Python Scheduler]
    G --> I[(MySQL :3306)]
```

### Deployment Components

| Component | Deployment |
|---|---|
| Cloud Provider | AWS |
| Compute | EC2 |
| Containerization | Docker |
| Orchestration | Docker Compose |
| Frontend | Nginx |
| Backend | Node.js + Express |
| Database | MySQL |
| HTTPS | Caddy |
| Domain | nip.io hostname |

### Production Application

The application is publicly accessible through HTTPS:

**https://3.108.114.206.nip.io**

### Deployment Commands

Pull the latest images:

```bash
docker compose pull
```

Start the database:

```bash
docker compose up -d mysql
```

Apply migrations:

```bash
docker compose run --rm backend npx prisma migrate deploy
```

Start the backend:

```bash
docker compose up -d backend
```

Start the frontend:

```bash
docker compose up -d frontend
```

Verify services:

```bash
docker compose ps
```

---

## 🔐 Security Considerations

Security is important for any workforce management platform because it stores employee and operational information.

Recommended production safeguards include:

- Authentication and role-based authorization.
- Restricted access to employee and roster management operations.
- Secure handling of database credentials.
- HTTPS for external communication.
- Database access restricted to internal services.
- Input validation on API requests.
- Protection against unauthorized destructive operations.
- Regular database backups.
- Restricted cloud security group rules.

**Deployment note:** The current assessment deployment should be treated as a demonstration environment, not a production-ready system. Authentication and authorization must be added and verified before using real employee data or exposing management operations to unrestricted users.

---

## 🧪 Testing & Validation

The application should be validated across its major workflows.

| Area | Validation |
|---|---|
| Employee Management | Create, update, and manage employee records |
| Brand Management | Configure brands and their processes |
| Pod Management | Assign employees and pod leads |
| Calendar Configuration | Validate different operating-day rules |
| Roster Generation | Execute the scheduling engine |
| Conflict Detection | Identify insufficient coverage and scheduling conflicts |
| Roster Modification | Verify the effect of changes |
| Database | Verify persistent records and relationships |
| Deployment | Verify frontend, backend, and database connectivity |

A successful build does not by itself prove that a complete monthly roster is feasible. The scheduler should also be tested with realistic sample data and representative scheduling constraints.

---

## 🔮 Future Improvements

Potential improvements to strengthen the platform include:

- Authentication and role-based access control.
- Improved scheduling fairness and workload balancing.
- Cross-month scheduling validation.
- More robust roster repair and re-optimization.
- Automated notifications for roster changes.
- Advanced workforce analytics.
- CSV and Excel roster exports.
- Audit logs for administrative operations.
- Better conflict explanations and resolution recommendations.
- Automated integration and end-to-end testing.
- Monitoring, backup, and recovery workflows.

---

## 💡 Design Principles

The system is built around the following principles:

1. **Constraint-driven scheduling:** Operational requirements should guide roster generation.
2. **Modular architecture:** Frontend, backend, database, and scheduling logic should remain independently maintainable.
3. **Data consistency:** Employee assignments and roster information should be stored in a structured relational database.
4. **Operational visibility:** Scheduling conflicts and coverage gaps should be visible to operations managers.
5. **Extensibility:** New brands, processes, employees, and scheduling rules should be configurable without major architectural changes.

---

## 🤝 Contributing

Contributions and suggestions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Test the affected workflows.
5. Submit a pull request describing the changes.

---

## 👨‍💻 Project Information

| Field | Details |
|---|---|
| Project | Smart Roster Management System |
| Category | Workforce Management / Scheduling |
| Frontend | React + TypeScript |
| Backend | Node.js + Express |
| Database | MySQL |
| ORM | Prisma |
| Scheduling Engine | Python + Google OR-Tools |
| Deployment | Docker + AWS EC2 |
| Developer | Pawan Nanaware |

---

## 📄 License

This project was developed as part of the DataStraw Technologies internship assessment.

Add a `LICENSE` file if you intend to distribute the project under an open-source license.

---

<p align="center">
  **Built with ❤️ using React, Node.js, Python, and Google OR-Tools.**
</p>

<p align="center">
  *Smart scheduling. Better workforce visibility. More reliable operations.*
</p>
