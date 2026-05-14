# Ordix Wiki Index

**Last updated**: 2026-05-15
**Total pages**: 12
**Status**: Core knowledge base established

---

This index catalogs all pages in the Ordix wiki. Automatically maintained by Claude Code.

## How to Use This Index

1. Browse by category to find relevant pages
2. Each entry has a one-line summary
3. Click [[links]] to navigate to full pages
4. See `log.md` for chronological history

---

## Entities

*Database entities and data models*

- [[Entities/User]] - Authenticated accounts with hybrid local + Keycloak auth
- [[Entities/Company]] - Multi-tenant isolation boundary with role-based access
- [[Entities/Project]] - Work containers, hierarchical, company-scoped
- [[Entities/Issue]] - Tasks/work items with hierarchical breakdown and multi-project support
- [[Entities/IssueUpdate]] - Status timeline with comments and responsible user assignment
- [[Entities/IssueProject]] - Many-to-many join with link types (ORIGIN/ESCALATED/SHARED)

---

## Concepts

*Technical concepts and implementations*

- [[Concepts/Authentication]] - Hybrid Keycloak SSO + legacy local auth with JWKS validation
- [[Concepts/Permissions]] - RBAC with Company roles (OWNER/ADMIN/MEMBER/VIEWER) and Project permissions

---

## Architecture

*System architecture and design*

- [[Architecture/Project-Overview]] - Full-stack project management app with Node.js, React, PostgreSQL
- [[Architecture/Domain-Model]] - Core entity relationships and design patterns

---

## Features

*User-facing features and functionality*

- [[Features/Statistics-Dashboard]] — Daily/sprint stats with red-flags + PDF export

---

## Comparisons

*Technology and approach comparisons*

(No pages yet)

---

## Decisions

*Architecture Decision Records (ADRs)*

- [[Decisions/002-Switch-to-Keycloak]] - Migration from local auth to Keycloak SSO (April 2026)
- [[Decisions/003-Company-Deletion-Behavior]] - Soft delete with project retention policy (April 2026)

---

## Statistics

- **Entities**: 6 (User, Company, Project, Issue, IssueUpdate, IssueProject)
- **Concepts**: 2 (Authentication, Permissions)
- **Architecture**: 2 (Project-Overview, Domain-Model)
- **Features**: 1 (Statistics-Dashboard)
- **Comparisons**: 0
- **Decisions**: 2 (002-Switch-to-Keycloak, 003-Company-Deletion-Behavior)

**Total**: 13 pages

---

## Missing Pages (Backlog)

### High Priority

**Entities** (5 remaining):
- ProjectColumn - Kanban board columns
- CompanyUser, ProjectMember, IssueResponsible, IssueUpdateResponsible (join tables)
- RefreshToken - OAuth refresh token storage

**Concepts** (1 remaining):
- TypeORM-Migrations - Schema management approach

**Decisions** (referenced but not created):
- 001-Use-TypeORM - Why TypeORM with migrations (not sync mode)

### Medium Priority

**Features**:
- Issue-Management - Full workflow from creation to closure
- RBAC - Role-based access control implementation
- Project-Hierarchies - How parent/child projects work

**Architecture**:
- Backend-Structure - Layered design (routes → services → entities)
- Frontend-Architecture - React + Zustand + React Query pattern
- API-Design - RESTful endpoint organization

### Low Priority

**Concepts**:
- Tech-Stack - Overview of all technologies used
- Development-Workflow - How to develop features
- Database-Migrations - Migration workflow

---

*Last synchronized with codebase*: 2026-04-29
*Health score*: 9/10 (core entities documented, critical concepts covered, ~20 broken links remaining)
*Next steps*: Fill join table entities, create architecture pages on demand
