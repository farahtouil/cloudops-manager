# CloudOps Manager

**CloudOps Manager** is a full-stack mini cloud administration console for centralizing projects, virtual servers (VPS/VM), deployed applications, live CPU/RAM telemetry, and threshold-based incident alerts.

It is built with **Next.js (App Router, TypeScript)**, **NestJS (TypeScript, REST API)**, **PostgreSQL + TypeORM**, **Nginx**, **Docker Compose**, and **Terraform** for single-AZ **AWS EC2** deployment.

---

## 1. Project Overview

Modern infrastructure teams need one place to track who owns which project, which servers are running in each cloud provider, what applications are deployed on them, and when resource usage crosses safe limits.

CloudOps Manager models that workflow in a lightweight, containerized platform:
- **Organization & Governance**: Group users into **Teams**, assign teams to **Projects**, and define deployment **Environments** (`dev`, `staging`, `prod`).
- **Infrastructure Inventory**: Register **Servers** (`AWS`, `OVH`, `Azure`, `GCP`) with CPU, RAM, storage, IP, and status (`ONLINE`, `OFFLINE`, `MAINTENANCE`), plus the **Applications** running on each server.
- **Automated Telemetry & Alerting**: A scheduled NestJS job simulates CPU, RAM, and availability metrics every 15 seconds and automatically triggers **Alerts** whenever a server exceeds a configured **AlertRule** threshold.
- **Dashboard & Triage**: A real-time overview of KPI counters, live server load charts, and an incident workflow (`OPEN` → `ACKNOWLEDGED` → `RESOLVED`).

---

## 2. Role-Based Access Control (RBAC)

Authentication uses **JWT** (`passport-jwt`) with a custom NestJS `RolesGuard` and role-aware Next.js UI:

| Role | Demo Account | Capabilities |
| --- | --- | --- |
| **ADMIN** | `admin@cloudops.io` / `admin123` | Full control: manage users, roles, teams, projects, environments, and all operations |
| **DEVOPS** | `devops@cloudops.io` / `devops123` | Manage servers, applications, alert rules, manual metric simulation, and acknowledge/resolve alerts |
| **VIEWER** | `viewer@cloudops.io` / `viewer123` | Read-only access to dashboard, projects, servers, monitoring charts, and alert history (plus own profile) |

*(Demo accounts and sample AWS/OVH infrastructure are auto-seeded on first boot when the database is empty.)*

---

## 3. Data Model (PostgreSQL + TypeORM)

The backend uses 9 relational entities:
- **`Team`** `1 ── *` **`User`** (`ADMIN`, `DEVOPS`, `VIEWER`)
- **`Team`** `1 ── *` **`Project`**
- **`Project`** `1 ── *` **`Environment`** (`dev`, `staging`, `prod`)
- **`Project`** `1 ── *` **`Server`**
- **`Server`** `1 ── *` **`Application`** (`* ── 1` `Environment`)
- **`Server`** `1 ── *` **`Metric`** (`cpuUsage`, `ramUsage`, `isUp`, `timestamp`)
- **`Server`** `1 ── *` **`AlertRule`** (`CPU` or `RAM`, `threshold`, `severity`)
- **`AlertRule`** `1 ── *` **`Alert`** (`OPEN`, `ACKNOWLEDGED`, `RESOLVED`)

---

## 4. How Monitoring & Alerting Work

1. **Scheduled Simulator (`MonitoringService`)**: Uses `@nestjs/schedule` (`@Interval(15000)`) to generate realistic CPU/RAM metrics every 15 seconds for every server based on its status (`ONLINE`, `MAINTENANCE`, or `OFFLINE`).
2. **Threshold Evaluation**: After saving each `Metric`, the service evaluates all `AlertRule` entries on that server. If `cpuUsage` or `ramUsage` exceeds `rule.threshold` and no `OPEN` alert already exists for that rule, a new `Alert` is created in PostgreSQL.
3. **Live UI Polling**: The Next.js Dashboard and Monitoring pages refresh every 15 seconds and plot CPU/RAM trends using a lightweight custom SVG chart (`MetricChart.tsx`).

---

## 5. Architecture & Technical Choices

- **NestJS Modular Backend (`backend/`)**: Organized into 6 domain modules (`auth`, `users`, `projects`, `servers`, `monitoring`, `alerts`) plus `seed`, using `bcryptjs` (pure JS) for portable Docker builds.
- **Next.js App Router Frontend (`frontend/`)**: Built with TypeScript and Tailwind CSS, using a standalone Next.js output (`output: 'standalone'`) and a zero-dependency SVG chart to avoid heavy charting libraries.
- **Nginx Reverse Proxy (`nginx/default.conf`)**: Acts as the single public HTTP entry point (port `80`), routing `/` to `frontend:3000` and `/api` to `backend:4000`. This eliminates CORS complexity and lets the frontend use same-origin `/api` requests everywhere.

### AWS Cloud Architecture (1 Availability Zone)

The cloud deployment (`terraform/`) provisions a single-AZ environment in **`us-east-1a`**:
- **VPC (`10.0.0.0/16`) + Internet Gateway + Public Subnet (`10.0.1.0/24`)**
- **Security Group**: Allows only ports `22` (SSH), `80` (HTTP), and `443` (HTTPS); ports `3000`, `4000`, and `5432` remain private inside Docker.
- **EC2 (`t3.small`, Ubuntu 24.04) + Elastic IP + EBS (`gp3`, 25 GB)**: Hosts all 4 Docker Compose containers, with PostgreSQL persisted to the EBS volume via the `postgres_data` Docker volume.

![CloudOps Manager - AWS 1-AZ Architecture](./docs/aws-architecture.jpg)

---

## 6. Repository Structure & Quick Run

```text
cloudops-manager/
├── backend/             # NestJS REST API, TypeORM entities, RBAC & monitoring simulator
├── frontend/            # Next.js App Router UI & SVG telemetry charts
├── nginx/               # Reverse proxy configuration (/ -> :3000, /api -> :4000)
├── terraform/           # 1-AZ AWS EC2 + EBS + VPC + Security Group provisioning
├── docs/                # Architecture diagram
├── docker-compose.yml   # Full 4-container stack (nginx, frontend, backend, postgres)
└── .env.example         # Environment variable template
```

- **Run locally with Docker Compose**:
  ```bash
  cp .env.example .env
  docker compose up --build -d
  ```
  Open `http://localhost`.
- **Deploy to AWS with Terraform**: Configure `terraform/terraform.tfvars` from `terraform.tfvars.example`, then run `terraform init && terraform apply` inside `terraform/`.
