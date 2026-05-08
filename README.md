# Ordix

Ordix is a full-stack project and issue management application for teams. It combines company/project membership, hierarchical projects, hierarchical issues, project columns, issue updates, and role-based access through Keycloak SSO.

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, TypeORM
- **Frontend**: React 19, Vite, TypeScript, Ant Design
- **State/data**: React Query, Zustand, Axios
- **Auth**: Keycloak OAuth2/OIDC
- **Database**: PostgreSQL 16
- **Monorepo**: npm workspaces
- **Local infra**: Docker Compose for PostgreSQL and Keycloak

## Project Structure

```text
ordix/
├── backend/                  # Express API server
│   ├── src/
│   │   ├── config/           # TypeORM/DataSource configuration
│   │   ├── dtos/             # Request/response DTOs
│   │   ├── entities/         # TypeORM entities
│   │   ├── middleware/       # Auth, permissions, error handling
│   │   ├── migrations/       # TypeORM migrations
│   │   ├── routes/           # REST API routes
│   │   ├── services/         # Business logic
│   │   └── index.ts          # Backend entrypoint
│   └── package.json
├── frontend/                 # React/Vite application
│   ├── src/
│   │   ├── auth/             # Keycloak bootstrap and API auth helpers
│   │   ├── components/       # Reusable UI components
│   │   ├── hooks/            # React hooks
│   │   ├── pages/            # Route pages
│   │   ├── services/         # Axios API client
│   │   ├── stores/           # Zustand stores
│   │   ├── types/            # Shared frontend types
│   │   └── App.tsx           # App routes
│   └── package.json
├── docker/                   # Keycloak realm and database init files
├── wiki/                     # Project knowledge base
├── docker-compose.yml        # PostgreSQL + Keycloak
└── package.json              # Root workspace scripts
```

## Core Domain

- **Companies**: organizations that own root projects and company membership.
- **Users**: application users linked to Keycloak identities.
- **Projects**: hierarchical project tree with unique project codes.
- **Project members**: project-level permissions.
- **Project columns**: configurable columns for project issue views.
- **Issues**: hierarchical work items with due dates, assignees, responsibles, ordering, and soft deletion.
- **Issue updates**: dated comments/status updates with responsible users.
- **Issue-project links**: issues can be linked into project scope through `IssueProject`.

## Prerequisites

- Node.js 18+
- npm
- Docker and Docker Compose

## Environment Setup

Copy the example env files:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

The default local services are:

- Backend API: `http://localhost:3001`
- Frontend: `http://localhost:5173`
- PostgreSQL: `localhost:5432`
- Keycloak: `http://localhost:8080`

## Install

From the repository root:

```bash
npm install
```

## Running Locally

Start PostgreSQL and Keycloak:

```bash
npm run docker:up
```

Run database migrations when needed:

```bash
npm run migration:run --workspace=backend
```

Start backend and frontend:

```bash
npm run dev
```

You can also run services separately:

```bash
npm run dev --workspace=backend
npm run dev --workspace=frontend
```

## Development Commands

Root workspace commands:

```bash
npm run dev          # Start backend and frontend
npm run build        # Build backend and frontend
npm run lint         # Lint backend and frontend
npm run format       # Format backend and frontend source
npm run docker:up    # Start PostgreSQL and Keycloak
npm run docker:down  # Stop Docker services
npm run docker:logs  # Follow PostgreSQL logs
```

Backend commands:

```bash
npm run dev --workspace=backend
npm run build --workspace=backend
npm run start --workspace=backend
npm run lint --workspace=backend
npm run format --workspace=backend
npm run migration:run --workspace=backend
npm run migration:revert --workspace=backend
```

Frontend commands:

```bash
npm run dev --workspace=frontend
npm run build --workspace=frontend
npm run preview --workspace=frontend
npm run lint --workspace=frontend
npm run typecheck --workspace=frontend
```

## API Overview

The API is served under `http://localhost:3001/api`.

Public routes:

- `GET /api/health`
- `/api/auth`

Protected routes require a valid Keycloak token and a matching Ordix user:

- `/api/admin`
- `/api/users`
- `/api/companies`
- `/api/projects`
- `/api/projects/:projectId/members`
- `/api/issues`
- `/api/updates`

## Authentication

The frontend initializes Keycloak before rendering the React app. API calls attach the current Keycloak access token through the Axios interceptor in `frontend/src/services/api.ts`.

The backend validates Keycloak JWTs in `keycloakAuthMiddleware` and requires the authenticated principal to be mapped to an Ordix user before allowing protected API access.

## Database and Migrations

The backend uses TypeORM with `synchronize: false`. Schema changes are managed through migrations in `backend/src/migrations`.

Migrations are not run automatically on backend startup in the current configuration. Run them explicitly:

```bash
npm run migration:run --workspace=backend
```

To revert the latest migration:

```bash
npm run migration:revert --workspace=backend
```

## Documentation

The most detailed project notes live in `wiki/`, especially:

- `wiki/pages/Architecture/Project-Overview.md`
- `wiki/pages/Architecture/Domain-Model.md`
- `wiki/pages/Concepts/Authentication.md`
- `wiki/pages/Concepts/Permissions.md`

## License

ISC
