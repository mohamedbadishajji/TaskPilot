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

- **Authentication**: register and sign in with a username and password, backed by JWT. Passwords are hashed with BCrypt. Every request after sign-in carries a `Bearer` token that Spring Security checks on each call. Repeated failed sign-ins are rate limited.
- **Projects**: users create projects (each with a unique short key, e.g. `OPS`) and become the owner automatically.
- **Project members**: owners add and remove members; any member can leave. A project always keeps at least one owner, and removing someone unassigns their tasks.
- **Boards**: each project starts with one board; owners can add more.
- **Tasks**: created inside a project, with:
  - **Status**: `TODO → IN_PROGRESS → IN_REVIEW → DONE` (drag a task between columns on the board)
  - **Priority**: `LOW / MEDIUM / HIGH / URGENT`
  - Assignee, reporter, due date, and free-form labels
  - Conflict detection: an edit based on an outdated copy of a task is refused instead of overwriting someone else's change
- **Notes**: private notes a project owner keeps about a member.
- **Team overview**: per-project statistics for owners (task counts by status and priority, progress per person).

## Who can do what

The backend enforces every rule below; the frontend only hides what you can't use.

| Action | Owner | Member | Not in the project |
|---|---|---|---|
| See the project, its boards, members and tasks | ✓ | ✓ | ✗ (403) |
| Create, edit and move tasks | ✓ | ✓ | ✗ |
| Delete a task | ✓ any task | only tasks they created | ✗ |
| Add or remove members, create boards | ✓ | ✗ (can leave) | ✗ |
| Team overview and notes | ✓ | ✗ | ✗ |

Tasks can only be assigned to project members and placed on boards of the same project. `GET /api/tasks` without a `projectId` returns tasks from your own projects only.

## API Overview

| Area | Endpoint | Notes |
|---|---|---|
| Auth | `POST /api/auth/register` | Create an account (public) |
| Auth | `POST /api/auth/login` | Returns a JWT (public, rate limited) |
| Users | `GET /api/users/me` | Current signed-in user |
| Users | `GET /api/users` | Directory for adding members (no email addresses) |
| Projects | `POST /api/projects` / `GET /api/projects` / `GET /api/projects/{id}` | Create, list yours, view one |
| Members | `GET/POST /api/projects/{projectId}/members`, `DELETE .../{userId}` | Membership |
| Boards | `GET/POST /api/projects/{projectId}/boards` | Boards within a project |
| Tasks | `POST/GET /api/tasks`, `GET/PATCH/DELETE /api/tasks/{id}` | Task CRUD; see below |
| Notes | `GET/POST /api/projects/{projectId}/members/{userId}/notes` | Owner-only notes on a member |
| Stats | `GET /api/projects/{projectId}/stats` | Owner-only statistics |

All endpoints except `/api/auth/**` require an `Authorization: Bearer <token>` header. Errors always come back as JSON (`status`, `error`, `message`, `path`): `401` when the token is missing, expired or invalid, `403` when you aren't allowed, `409` on a conflicting edit, `429` (with `Retry-After`) when sign-in is rate limited.

**Tasks in detail**
- `GET /api/tasks` filters: `projectId`, `status`, `priority`, `assigneeId`, `label`, `search`. Paged with `page` (from 0) and `size` (default 200, max 500); the `X-Total-Count` header holds the total.
- `PATCH /api/tasks/{id}` changes only the fields you send. Send `clearAssignee: true` or `clearDueDate: true` to empty those fields, and `version` (from the task you loaded) to get a `409` instead of overwriting a newer change.

## Running the Project

### Prerequisites
- Java 17+
- Maven
- Node.js 18+ and npm
- Docker (for PostgreSQL and for the integration tests)

### Option A: everything in Docker

```bash
cp .env.example .env        # then set JWT_SECRET, e.g. openssl rand -base64 48
docker compose up --build
```

Open `http://localhost:3000`. The database is exposed on port 5433 and the API on 8080.

### Option B: run each part yourself

**1. PostgreSQL on port 5433**

```bash
docker run --name taskpilot-db-5433 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=taskpilot -p 5433:5432 -d postgres:16
```

On later runs, start the existing container: `docker start taskpilot-db-5433`.

**2. Backend (port 8080)**

```bash
cd backend
mvn spring-boot:run
```

Flyway creates and updates the schema from `src/main/resources/db/migration` on startup. To change the schema, add a new `V<n>__description.sql` file; never edit one that has already run. Databases created before Flyway was added are detected and kept as they are.

Environment variables (all optional locally):
- `DB_URL`: JDBC URL (default `jdbc:postgresql://127.0.0.1:5433/taskpilot`)
- `DB_USERNAME` / `DB_PASSWORD`: database credentials (default `postgres` / `postgres`)
- `JWT_SECRET`: token signing key, at least 32 bytes. If it isn't set, a random key is generated at startup and everyone is signed out on each restart. **Always set it outside your own machine.**
- `JWT_EXPIRATION_MS`: token lifetime in ms (default 24h)
- `SHOW_SQL`: `true` to log SQL queries
- `FORWARD_HEADERS_STRATEGY`: `native` when running behind a reverse proxy, so rate limiting sees real client addresses

> The datasource URL uses `127.0.0.1` rather than `localhost`: on some Windows/Docker Desktop setups `localhost` resolves to IPv6 and reaches a different listener than the Docker port mapping.

**3. Frontend (port 5173)**

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api/*` to `http://localhost:8080`, so no CORS setup is needed.

## Tests

```bash
cd backend
mvn verify
```

`mvn test` runs the unit tests; `mvn verify` also runs the integration tests (`*IT.java`), which start the whole app against a throwaway PostgreSQL in Docker (Testcontainers) and check the permission rules, authentication, rate limiting, validation and conflict handling. GitHub Actions runs the same command, plus a frontend build, on every push and pull request (`.github/workflows/ci.yml`).

## Notes for Production

- Set `JWT_SECRET` and `DB_PASSWORD` to strong, unique values through environment variables; never commit them.
- Login rate limiting is kept in memory: it resets on restart and isn't shared between several backend instances. Use a shared store (e.g. Redis) if you run more than one.
- Serve everything over HTTPS, and review CORS if the frontend and backend end up on different origins.
- Use a managed PostgreSQL instance rather than a local container.
