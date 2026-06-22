# TaskFlow

TaskFlow is a full-stack project management dashboard for teams that need a clear way to plan projects, assign work, collaborate, and understand progress. It combines a drag-and-drop Kanban board with workspace-based access control, comments, deadlines, filters, and workload analytics.

![React](https://img.shields.io/badge/React-19-149eca)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169e1)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)

## Highlights

- Secure registration and login with short-lived access tokens and refresh tokens
- Workspace isolation and `OWNER`, `ADMIN`, and `MEMBER` permissions
- Project and task management with priorities, assignees, deadlines, and persisted statuses
- Drag-and-drop Kanban workflow: To Do, In Progress, Review, and Done
- Task discussions and manager moderation
- Search and priority filters
- Progress, overdue work, status distribution, and team workload dashboards
- PostgreSQL in Docker and a zero-service SQLite fallback for local development
- Seeded demo workspace, API tests, frontend tests, CI, and Codespaces support

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, dnd-kit, Recharts |
| Backend | FastAPI, SQLAlchemy 2, Alembic, Pydantic |
| Database | PostgreSQL 16 (SQLite development fallback) |
| Security | JWT access/refresh tokens, Argon2 password hashing, RBAC |
| Tooling | Docker Compose, pytest, Ruff, Vitest, ESLint, GitHub Actions |

## Quick start with Docker

Prerequisites: Docker Desktop or Docker Engine with Compose.

```bash
docker compose up --build
```

Open:

- Application: http://localhost:5173
- OpenAPI documentation: http://localhost:8000/docs
- Health check: http://localhost:8000/health

Migrations and demo data are applied automatically when the backend starts.

## Demo accounts

All demo accounts use the password `DemoPass123!`.

| Role | Email |
|---|---|
| Owner | `owner@taskflow.dev` |
| Admin | `admin@taskflow.dev` |
| Member | `member@taskflow.dev` |

## Run without Docker

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

The default database is `backend/taskflow.db`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Codespaces

Choose **Code → Codespaces → Create codespace on main**. The dev container builds the Docker services and starts the application automatically. Ports `5173` and `8000` are forwarded.

## Architecture

```mermaid
flowchart LR
    UI["React + TanStack Query"] -->|"JWT REST API"| API["FastAPI"]
    API --> AUTH["Authentication & RBAC"]
    API --> ORM["SQLAlchemy"]
    ORM --> DB[("PostgreSQL")]
    API --> DOCS["OpenAPI /docs"]
```

Core relationships:

```mermaid
erDiagram
    USER ||--o{ WORKSPACE_MEMBER : joins
    WORKSPACE ||--o{ WORKSPACE_MEMBER : contains
    WORKSPACE ||--o{ PROJECT : owns
    PROJECT ||--o{ TASK : contains
    USER ||--o{ TASK : creates
    USER o|--o{ TASK : assigned
    TASK ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
```

## Permission model

| Capability | Owner | Admin | Member |
|---|:---:|:---:|:---:|
| View projects and tasks | ✓ | ✓ | ✓ |
| Create and update tasks | ✓ | ✓ | ✓ |
| Comment on tasks | ✓ | ✓ | ✓ |
| Create and manage projects | ✓ | ✓ | — |
| Add or remove members | ✓ | ✓* | — |
| Promote admins | ✓ | — | — |
| Delete workspace | ✓ | — | — |

\* Admins can manage members but cannot manage other admins or the owner.

## API overview

All application endpoints are under `/api/v1`.

- `/auth` — registration, login, refresh, current user
- `/workspaces` — workspace CRUD and membership
- `/workspaces/{id}/projects` — project listing and creation
- `/projects/{id}/tasks` — task listing, search, filters, and creation
- `/tasks/{id}` — task details and updates
- `/tasks/{id}/comments` — task discussion
- `/workspaces/{id}/analytics` — progress and workload metrics

FastAPI publishes the complete interactive contract at `/docs`.

## Quality checks

```bash
cd backend
ruff check .
pytest -q

cd ../frontend
npm run lint
npm test
npm run build
```

GitHub Actions runs the same checks and builds all Docker images.

## Environment configuration

Copy the `.env.example` files when customization is needed. Never commit real secrets.

Important backend variables:

- `DATABASE_URL`
- `SECRET_KEY`
- `ACCESS_TOKEN_MINUTES`
- `REFRESH_TOKEN_DAYS`
- `CORS_ORIGINS`

Frontend:

- `VITE_API_URL`

## Interview talking points

> I built a full-stack project management platform with React and FastAPI. I designed workspace-level RBAC, JWT access and refresh token flows, relational PostgreSQL models, protected REST APIs, optimistic drag-and-drop task updates, team analytics, Docker-based development, migrations, automated tests, and CI.

Useful design discussions include tenant isolation, authorization at the data boundary, optimistic UI rollback, refresh-token tradeoffs, task ordering, and evolving fixed workflow states into configurable project workflows.

## Future improvements

- Object-storage file attachments
- WebSocket activity updates and notifications
- Configurable workflows and task labels
- Audit log and activity feed
- Email invitations and password recovery
- Full-text PostgreSQL search

## License

MIT
