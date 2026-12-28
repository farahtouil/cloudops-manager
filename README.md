# CloudOps Manager

Mini cloud infrastructure administration console built with **Next.js (App Router, TypeScript)**, **NestJS (TypeScript, REST API)**, **TypeORM + PostgreSQL**, and **Docker Compose** (ready for **AWS EC2** deployment).

---

## 1. Architecture & Design Choices

- **Backend (`backend/`) — NestJS + TypeORM + PostgreSQL**
  - **Modular structure**: 6 simple modules (`auth`, `users`, `projects`, `servers`, `monitoring`, `alerts`) plus `seed`.
  - **Database**: PostgreSQL 16 with TypeORM (`synchronize: true` for fast development & academic deployment).
  - **Security (RBAC)**: JWT authentication (`passport-jwt`) + custom `RolesGuard` (`ADMIN`, `DEVOPS`, `VIEWER`).
  - **Monitoring Simulator**: `@nestjs/schedule` (`@Interval(15000)`) generates CPU/RAM metrics every 15 seconds and triggers `Alert` records automatically whenever an `AlertRule` threshold is exceeded.
- **Frontend (`frontend/`) — Next.js App Router + TypeScript + Tailwind CSS**
  - Simple client-side `apiFetch` helper with JWT bearer token storage.
  - Zero heavy chart dependencies: custom lightweight SVG chart (`MetricChart.tsx`) for CPU & RAM telemetry.
  - Role-aware UI: hides write actions for `VIEWER`, shows infrastructure actions for `DEVOPS`, and shows full governance (users, teams, projects) for `ADMIN`.
- **Infrastructure (`docker-compose.yml` + `nginx/default.conf`)**
  - 4 containers: `nginx` (sole public HTTP entry point on port `80`), `frontend` (internal `:3000`), `backend` (internal `:4000`), and `postgres` (internal `:5432` with persistent `postgres_data` volume backed by the EC2 EBS volume).

![CloudOps Manager - AWS 1-AZ Architecture](./docs/aws-architecture.jpg)

---

## 2. Demo Accounts (Auto-Seeded on First Boot)

| Role   | Email               | Password   | Permissions                                  |
| ------ | ------------------- | ---------- | -------------------------------------------- |
| ADMIN  | `admin@cloudops.io` | `admin123` | Full access (users, teams, projects, ops)    |
| DEVOPS | `devops@cloudops.io`| `devops123`| Servers, applications, alert rules & alerts  |
| VIEWER | `viewer@cloudops.io`| `viewer123`| Read-only dashboard, monitoring & history    |

---

## 3. Quick Start with Docker Compose (Recommended)

1. Copy the environment file:
   ```bash
   cp .env.example .env
   ```
2. Build and start PostgreSQL, NestJS backend, Next.js frontend, and Nginx:
   ```bash
   docker compose up --build -d
   ```
3. Open the app (via Nginx):
   - Frontend: http://localhost
   - Backend API: http://localhost/api

---

## 4. Local Development (Without Docker for Nest/Next)

1. Start only PostgreSQL in Docker:
   ```bash
   docker compose up -d postgres
   ```
2. Run the NestJS backend:
   ```bash
   cd backend
   npm install
   npm run start:dev
   ```
3. Run the Next.js frontend in a second terminal:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## 5. Deploying on AWS (EC2 + Docker Compose)

1. **Launch an AWS EC2 instance** (Ubuntu 24.04 LTS, `t3.small` or `t2.small` recommended for building Docker images).
2. **Configure Security Group inbound rules** (managed automatically by `terraform/`):
   - Port `22` (SSH) — Your IP
   - Port `80` (HTTP via Nginx) — `0.0.0.0/0`
   - Port `443` (HTTPS via Nginx) — `0.0.0.0/0`
3. **Install Docker & Docker Compose on EC2**:
   ```bash
   sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
   sudo usermod -aG docker $USER
   newgrp docker
   ```
4. **Clone the repository and configure `.env`**:
   ```bash
   git clone <your-github-repo-url>
   cd cloudops-manager
   cp .env.example .env
   ```
   Edit `.env` and set a strong `JWT_SECRET` (Nginx already routes `/api` to NestJS automatically):
   ```env
   JWT_SECRET=your_super_secret_random_string
   NEXT_PUBLIC_API_URL=/api
   ```
5. **Start the stack**:
   ```bash
   docker compose up --build -d
   ```
   Access `http://<YOUR_EC2_PUBLIC_IP>`.

---

## 6. Suggested Work Split (2 Students)

- **Student 1**: `backend/src/auth`, `users`, `projects` + `frontend/src/app/login`, `projects`, `users`.
- **Student 2**: `backend/src/servers`, `monitoring`, `alerts` + `frontend/src/app/page.tsx`, `servers`, `monitoring`, `alerts`.
