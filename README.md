# TaskPilot

TaskPilot is a full-stack task and project management app, inspired by tools like Jira/Trello. Users can create projects, organize work on boards, track tasks through a status pipeline, assign teammates, and leave notes on team members within a project.

## Tech Stack

**Backend**
- **Java 17** + **Spring Boot 3.3.2**
- **Spring Web** — REST API
- **Spring Data JPA** (Hibernate) — ORM / persistence
- **Spring Security** — authentication & endpoint authorization
- **JWT (JJWT 0.12.6)** — stateless token-based authentication
- **PostgreSQL** — relational database (run locally via Docker)
- **Lombok** — reduces boilerplate (getters/setters/constructors/builders)
- **Maven** — build tool

**Frontend**
- **React 18** + **Vite 5** — UI and dev/build tooling
- **React Router 6** — client-side routing
- **Axios** — HTTP client for calling the backend API
- **Three.js** — animated background visuals

## Project Structure

```
taskpilot/
├── backend/
│   ├── src/main/java/com/taskpilot/
│   │   ├── controller/     # REST endpoints
│   │   ├── model/          # JPA entities & enums
│   │   ├── security/       # JWT filter, user details service
│   │   └── config/         # Spring Security configuration
│   └── src/main/resources/
│       └── application.yml
└── frontend/
    ├── src/
    │   ├── pages/           # Login, Register, Dashboard, Projects, Board
    │   ├── components/      # Navbar, TaskCard, TaskModal, MembersPanel, etc.
    │   ├── context/         # AuthContext (holds logged-in user/token state)
    │   └── api/client.js    # Axios instance (baseURL: /api)
    └── vite.config.js       # dev server + API proxy config
```

## Core Features

- **Authentication** — register/login with email + password, backed by JWT. Passwords are hashed with BCrypt and never stored or transmitted in plain text. Every request after login carries a `Bearer` token that Spring Security validates on each call.
- **Projects** — users create projects (each with a unique short key, e.g. `TP`), and become the project owner automatically.
- **Project members** — owners can add/remove members and assign each one a project-level role (`OWNER` or `MEMBER`).
- **Boards** — each project can have one or more boards to organize tasks visually.
- **Tasks** — created inside a project, optionally placed on a board, with:
  - **Status**: `TODO → IN_PROGRESS → IN_REVIEW → DONE`
  - **Priority**: `LOW / MEDIUM / HIGH / URGENT`
  - Assignee, reporter, due date, and free-form labels
- **Notes** — team members can leave notes on other project members (e.g. feedback, reminders), each tied to an author and a target user.
- **Stats** — per-project statistics endpoint for dashboard summaries (task counts by status, etc.).
- **User roles** — a global `Role` (`ADMIN` / `MEMBER`) in addition to per-project roles.

## API Overview

| Area | Endpoint | Notes |
|---|---|---|
| Auth | `POST /api/auth/register` | Create an account (public) |
| Auth | `POST /api/auth/login` | Returns a JWT (public) |
| Users | `GET /api/users/me` | Current logged-in user |
| Users | `GET /api/users` | List users |
| Projects | `POST /api/projects` / `GET /api/projects` / `GET /api/projects/{id}` | Create/list/view projects |
| Members | `GET/POST /api/projects/{projectId}/members`, `DELETE .../{userId}` | Manage project membership |
| Boards | `GET/POST /api/projects/{projectId}/boards` | Manage boards within a project |
| Tasks | `POST/GET /api/tasks`, `GET/PATCH/DELETE /api/tasks/{id}` | Full task CRUD |
| Notes | `GET/POST /api/projects/{projectId}/members/{userId}/notes` | Notes on a specific member |
| Stats | `GET /api/projects/{projectId}/stats` | Project statistics |

All endpoints except `/api/auth/**` and `/h2-console/**` require a valid `Authorization: Bearer <token>` header.

## Running the Project

### Prerequisites
- Java 17+
- Maven (or use the included wrapper if present)
- Node.js 18+ and npm
- Docker (for running PostgreSQL locally)

### 1. Start PostgreSQL

```bash
docker run --name taskpilot-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=taskpilot -p 5432:5432 -d postgres:16
```

This spins up a PostgreSQL 16 container with a `taskpilot` database, user `postgres`, password `postgres` (matching the backend's defaults). On future runs, just start the existing container instead of recreating it:
```bash
docker start taskpilot-db
```

To inspect the database directly:
```bash
docker exec -it taskpilot-db psql -U postgres -d taskpilot -c "\dt"
```

### 2. Backend (port 8080)

```bash
cd backend
mvn spring-boot:run
```

The schema is created/kept in sync automatically from the JPA entities (`ddl-auto: update`) — no manual migrations needed for local development.

Environment variables (optional overrides — all default to match the Docker command above):
- `DB_URL` — JDBC URL (default: `jdbc:postgresql://127.0.0.1:5432/taskpilot`)
- `DB_USERNAME` — database user (default: `postgres`)
- `DB_PASSWORD` — database password (default: `postgres`)
- `JWT_SECRET` — signing key for tokens (defaults to a dev placeholder)
- `JWT_EXPIRATION_MS` — token lifetime in ms (defaults to 24h)

> **Note:** the datasource URL uses `127.0.0.1` rather than `localhost`. On some Windows/Docker Desktop (WSL2) setups, `localhost` can resolve to IPv6 and hit a different listener than the Docker port mapping, causing connection/auth errors. `127.0.0.1` avoids that ambiguity.

### 3. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. In development, Vite proxies any request to `/api/*` straight to `http://localhost:8080`, so the frontend and backend behave as same-origin — no CORS configuration needed locally.

### 4. Try it out

1. Register a new account on the frontend.
2. Log in — the JWT is stored client-side and attached automatically to future requests (see `src/api/client.js`).
3. Create a project, add a board, create tasks, assign teammates, and move tasks through their status pipeline.

## Notes for Production

- Replace the default `JWT_SECRET` and `DB_PASSWORD` with strong, unique values via environment variables — never commit real credentials.
- Switch `ddl-auto` from `update` to a proper migration tool (e.g. Flyway) so schema changes are explicit and versioned rather than auto-applied.
- Enable HTTPS and review CORS settings if the frontend and backend are deployed on different origins.
- Use a managed/production-grade PostgreSQL instance rather than the local Docker container shown above.