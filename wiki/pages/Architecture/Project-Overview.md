# Ordix Project Overview

**Type**: Architecture
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [README.md, CLAUDE.md]
**Related**: [[Architecture/Backend-Structure]], [[Architecture/Frontend-Architecture]], [[Concepts/Tech-Stack]]

---

## Summary

Ordix is a full-stack project management application built with Node.js/Express backend, React frontend, and PostgreSQL database. It implements issue tracking with hierarchical structure, role-based access control via Keycloak SSO, and modern state management patterns.

## What is Ordix?

Ordix is an enterprise-grade project and issue management system designed for teams. It allows users to:
- Create and manage projects
- Track issues/tasks with hierarchical relationships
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
- **Status**: In progress
- See: Migration `1776360000000-RenameTaskStatusUpdatesToIssueUpdates.ts`

## Core Domain Model

### Main Entities
- **[[Entities/User]]** - User accounts (managed by Keycloak)
- **[[Entities/Project]]** - Projects containing issues
- **[[Entities/Issue]]** - Tasks/issues within projects (formerly "Task")
- **[[Entities/ProjectColumn]]** - Column definitions for kanban boards
- **[[Entities/IssueUpdate]]** - Status tracking for issues (formerly "TaskStatusUpdate")

### Relationships
- Projects → Issues (one-to-many)
- Issues → Issues (hierarchical parent-child)
- Issues → IssueUpdates (one-to-many)
- IssueUpdates → Responsible Users (many-to-many)

See: [[Architecture/Database-Schema]] for full ER diagram

## API Design

RESTful API on `http://localhost:3001/api`:

- `/health` - Health check
- `/auth` - Authentication (Keycloak integration)
- `/users` - User management
- `/projects` - Project CRUD
- `/projects/:id/columns` - Project columns (nested resource)
- `/issues` - Issue management
- `/issue-updates` - Issue status tracking (formerly `/task-status`)

See: [[Architecture/API-Design]] for full endpoint documentation

## Development Workflow

1. **Start services**: `npm run dev` from root
2. **Database**: Auto-starts via docker-compose
3. **Migrations**: Applied automatically on backend startup
4. **Hot reload**: Both frontend (Vite HMR) and backend (nodemon) watch for changes

See: `wiki/raw/SETUP_GUIDE.md` for detailed setup

## Current State (as of 2026-04-29)

### Completed Features
✅ User authentication via Keycloak
✅ Role-based permissions (Admin, Manager, User)
✅ Project management
✅ Hierarchical issue structure
✅ Issue status updates
✅ Project columns (kanban)
✅ TypeORM migrations

### Recently Completed
✅ Task → Issue terminology migration (April 2026, commit 1fa7d05)
✅ Keycloak SSO integration (April 2026)

### Known Issues
- Status update creation has debugging logs (see DEBUG_STATUS_UPDATE_ISSUE.md in project root)

## Cross-References

- **Mentioned in**: [[wiki/index]]
- **See also**: [[Architecture/Backend-Structure]], [[Architecture/Frontend-Architecture]], [[Concepts/Tech-Stack]]
- **Related decisions**: [[Decisions/001-Use-TypeORM]], [[Decisions/002-Switch-to-Keycloak]]

## Open Questions

- Should wiki be integrated into main app UI or kept separate?
- Migration strategy for existing installations when terminology changes?
- Performance optimization needed for large project/issue hierarchies?

## Changelog

- **2026-04-29**: Initial wiki page created from README.md and CLAUDE.md
