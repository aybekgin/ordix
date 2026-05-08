# Ordix Project Overview

**Type**: Architecture
**Created**: 2026-04-29
**Last Updated**: 2026-05-08
**Sources**: [README.md, CLAUDE.md, backend/src/index.ts, backend/src/ormconfig.ts, frontend/src/App.tsx]
**Related**: [[Architecture/Backend-Structure]], [[Architecture/Frontend-Architecture]], [[Concepts/Tech-Stack]]

---

## Summary

Ordix is a full-stack project and issue management application built with a Node.js/Express backend, React frontend, PostgreSQL database, and Keycloak SSO. It implements company/project membership, hierarchical project and issue structures, configurable project columns, issue status updates, and role-based access control.

## What is Ordix?

Ordix is an enterprise-grade project and issue management system designed for teams. It allows users to:
- Create and manage companies and projects
- Track issues with hierarchical relationships
- Organize work using customizable project columns (kanban-style)
- Control access through role-based permissions
- Track issue status updates with responsible parties

## Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **ORM**: TypeORM with PostgreSQL
- **Authentication**: Keycloak (SSO/OAuth2)
- **Architecture**: Layered design (Routes → Services → Entities)

### Frontend
- **Framework**: React 19
- **Build Tool**: Vite
- **Language**: TypeScript (strict mode)
- **State Management**:
  - Zustand (global UI state)
  - React Query (server state)
- **UI Library**: Ant Design
- **Routing**: React Router

### Database
- **DBMS**: PostgreSQL 16
- **Migration Tool**: TypeORM migrations
- **Containerization**: Docker Compose

### Development
- **Monorepo**: npm workspaces
- **Dev Server**: Nodemon (backend), Vite HMR (frontend)
- **Concurrency**: All services via `npm run dev` from root

## Project Structure

```
ordix/
├── backend/              # Express API (port 3001)
│   ├── src/
│   │   ├── entities/    # TypeORM models
│   │   ├── migrations/  # Database migrations
│   │   ├── routes/      # API endpoints
│   │   ├── services/    # Business logic
│   │   ├── dtos/        # Data transfer objects
│   │   ├── middleware/  # Express middleware
│   │   └── config/      # Database & app config
│   └── package.json
│
├── frontend/            # React app (port 5173)
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Route components
│   │   ├── hooks/       # Custom React hooks
│   │   ├── stores/      # Zustand stores
│   │   ├── services/    # API client (axios)
│   │   └── types/       # TypeScript definitions
│   └── package.json
│
├── wiki/                # LLM-maintained knowledge base
│   ├── raw/            # Source documents
│   ├── pages/          # Generated wiki pages
│   └── assets/         # Media files
│
├── docker/              # Docker configuration
├── CLAUDE_WIKI.md      # Wiki schema
└── package.json        # Root workspace config
```

## Key Architectural Decisions

### Decision 001: TypeORM with Migrations (not sync)
- **Date**: Early development
- **Rationale**: Production-safe schema management
- **Status**: Accepted
- See: [[Decisions/001-Use-TypeORM]]

### Decision 002: Switch to Keycloak from JWT
- **Date**: 2026-04-16
- **Rationale**: Need for SSO, centralized user management, OAuth2 compliance
- **Impact**: Major refactor of authentication system
- **Status**: Accepted, implemented
- See: [[Decisions/002-Switch-to-Keycloak]], [[Concepts/Authentication]]

### Decision 003: Rename Task → Issue
- **Date**: 2026-04-29
- **Rationale**: Better terminology alignment with project management standards
- **Status**: Implemented in the current codebase; some legacy `Task*` DTO/migration names remain for compatibility/history
- See: Migration `1776360000000-RenameTaskStatusUpdatesToIssueUpdates.ts`

## Core Domain Model

### Main Entities
- **[[Entities/User]]** - Ordix users linked to Keycloak identities
- **[[Entities/Company]]** - Companies that own root projects and company membership
- **[[Entities/Project]]** - Hierarchical projects with unique project codes
- **[[Entities/ProjectMember]]** - Project-level permissions
- **[[Entities/Issue]]** - Hierarchical work items/issues
- **[[Entities/IssueProject]]** - Project links for issues, including shared/delegated relationships
- **[[Entities/ProjectColumn]]** - Column definitions for kanban boards
- **[[Entities/IssueUpdate]]** - Status tracking for issues (formerly "TaskStatusUpdate")

### Relationships
- Companies → Projects (one-to-many)
- Projects → Projects (hierarchical parent-child)
- Projects → IssueProject → Issues (many-to-many-style project scoping/linking)
- Issues → Issues (hierarchical parent-child)
- Issues → IssueUpdates (one-to-many)
- IssueUpdates → Responsible Users (many-to-many)

See: [[Architecture/Database-Schema]] for full ER diagram

## API Design

RESTful API on `http://localhost:3001/api`:

- `/health` - Health check
- `/auth` - Authentication and current-user integration
- `/admin` - Administrative operations
- `/users` - User management
- `/companies` - Company management
- `/projects` - Project CRUD and project hierarchy
- `/projects/:id/columns` - Project columns (nested resource)
- `/projects/:projectId/members` - Project membership
- `/issues` - Issue management
- `/updates` - Issue status/comment updates

See: [[Architecture/API-Design]] for full endpoint documentation

## Development Workflow

1. **Start infrastructure**: `npm run docker:up` from root starts PostgreSQL and Keycloak
2. **Run migrations when needed**: `npm run migration:run --workspace=backend`
3. **Start app services**: `npm run dev` from root starts backend and frontend
4. **Hot reload**: Both frontend (Vite HMR) and backend (nodemon) watch for changes

Current TypeORM configuration uses `synchronize: false` and `migrationsRun: false`, so migrations are explicit rather than automatic on backend startup.

See: `wiki/raw/SETUP_GUIDE.md` for detailed setup

## Current State (as of 2026-05-08)

### Completed Features
✅ User authentication via Keycloak
✅ Role-based permissions (Admin, Manager, User)
✅ Company management and company membership
✅ Project management
✅ Project hierarchy
✅ Hierarchical issue structure
✅ Issue status updates
✅ Project columns (kanban)
✅ TypeORM migrations

### Recently Completed
✅ Task → Issue terminology migration (April 2026)
✅ Keycloak SSO integration (April 2026)

### Known Issues / Cleanup Notes
- `issueUpdates` route still contains debug `console.log` calls around create/update flows.
- Some legacy files and API helper names still use `task` terminology even though the active domain is `issue`.
- Root README was refreshed on 2026-05-08; older generated docs may still contain references to the initial users-only scaffold.

## Cross-References

- **Mentioned in**: [[wiki/index]]
- **See also**: [[Architecture/Backend-Structure]], [[Architecture/Frontend-Architecture]], [[Concepts/Tech-Stack]]
- **Related decisions**: [[Decisions/001-Use-TypeORM]], [[Decisions/002-Switch-to-Keycloak]]

## Open Questions

- Should wiki be integrated into main app UI or kept separate?
- Migration strategy for existing installations when terminology changes?
- Performance optimization needed for large project/issue hierarchies?

## Changelog

- **2026-05-08**: Refreshed overview to match current code: Keycloak-protected API, companies/projects/issues domain, `/api/updates`, and explicit TypeORM migrations.
- **2026-04-29**: Initial wiki page created from README.md and CLAUDE.md
