# Domain Model

**Type**: Architecture
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [backend/src/entities/*.ts]
**Related**: [[Architecture/Project-Overview]] [[Entities/User]] [[Entities/Project]] [[Entities/Issue]]

---

## Summary

Ordix domain model centers on Companies → Projects → Issues hierarchy with User collaboration and multi-tenancy support. Core pattern: Issues track work, Projects organize issues, Companies isolate tenants. Relationships use TypeORM with explicit foreign keys and join tables for many-to-many.

## Core Entities

### Primary Domain Objects

- **[[Entities/User]]** - Authenticated accounts (hybrid local + Keycloak)
- **[[Entities/Company]]** - Multi-tenant isolation boundary
- **[[Entities/Project]]** - Work container, hierarchical
- **[[Entities/Issue]]** - Task/work item, hierarchical, multi-project
- **[[Entities/IssueUpdate]]** - Status timeline + comments

### Join Tables (Many-to-Many)

- **CompanyUser** - User membership in companies
- **ProjectMember** - User membership in projects (team collaboration)
- **IssueProject** - Issue belongs to projects (cross-project tasks)
- **IssueResponsible** - Additional responsible users for issues
- **IssueUpdateResponsible** - Responsible users for specific updates

### Supporting Entities

- **ProjectColumn** - Kanban board columns (customizable per project)
- **RefreshToken** - OAuth refresh token storage (Keycloak integration)

## Entity Relationship Diagram

```
Company
 ├─ hasMany → User (primary_company_id)
 ├─ hasMany → Project (company_id)
 └─ hasMany → CompanyUser (many-to-many with User)

User
 ├─ belongsTo → Company (primary_company_id)
 ├─ hasMany → Project (as manager)
 ├─ hasMany → Issue (as assignee)
 ├─ hasMany → IssueUpdate (as author)
 └─ manyToMany → Company (via CompanyUser)
 └─ manyToMany → Project (via ProjectMember)

Project
 ├─ belongsTo → Company (company_id)
 ├─ belongsTo → User (manager_id)
 ├─ belongsTo → Project (parent_id - self-referential)
 ├─ hasMany → Project (children)
 └─ manyToMany → Issue (via IssueProject)

Issue
 ├─ belongsTo → User (assignee_id)
 ├─ belongsTo → Issue (parent_id - self-referential)
 ├─ hasMany → Issue (children)
 ├─ hasMany → IssueUpdate (timeline)
 └─ manyToMany → Project (via IssueProject)
 └─ manyToMany → User (via IssueResponsible)

IssueUpdate
 ├─ belongsTo → Issue (issue_id)
 ├─ belongsTo → User (author_id)
 └─ hasMany → IssueUpdateResponsible (cascade)
```

## Key Design Patterns

### 1. Multi-Tenancy via Company

**Pattern**: Company as top-level isolation boundary.

- Users belong to primary company + can be members of others (CompanyUser)
- Projects scoped to company
- Issues inherit company scope from projects
- Query pattern: Always filter by user's company access

**Trade-off**: Shared database with application-level isolation (not schema-per-tenant).

### 2. Hierarchical Self-Referencing

**Pattern**: parent_id self-join for tree structures.

Applied to:
- **Project**: Parent/child projects (organizational hierarchy)
- **Issue**: Parent/child issues (task breakdown)

**Depth**: Unlimited nesting (no enforced max depth).

**Trade-off**: Flexible but complex queries (recursive CTEs for full tree).

### 3. Timeline-Based Status

**Pattern**: No status field on Issue - status derived from IssueUpdate timeline.

**Why**:
- Full audit trail (who, when, why status changed)
- Comments attached to status changes
- Historical status queries possible

**Current status**: Latest IssueUpdate with non-null `status_type`.

**Trade-off**: Query complexity (ORDER BY created_at DESC LIMIT 1) vs. direct field access.

### 4. Many-to-Many with Explicit Join Tables

**Pattern**: Explicit entities for all M:N relationships (not @ManyToMany with auto-join).

**Examples**:
- IssueProject: Issue can belong to multiple projects
- ProjectMember: User can be member of multiple projects
- CompanyUser: User can belong to multiple companies

**Why**: Allows adding metadata to relationship (e.g., join date, role on project).

## Business Rules Enforced by Model

1. **User must have primary company** (primary_company_id) - though schema allows null
2. **Project must have manager** (manager_id required)
3. **Issue can have zero or one assignee** (assignee_id nullable)
4. **IssueUpdate must have author and comment** (both required)
5. **Unique constraints**: User.email, User.account, User.keycloak_id, Project.code

## Data Flow Examples

### Creating an Issue

```
1. User selects Project
2. System checks User is ProjectMember or Project.manager
3. Create Issue (assignee_id, parent_id optional)
4. Create IssueProject link (issue_id, project_id)
5. Create first IssueUpdate (status=BACKLOG, author=current user)
6. Return Issue with embedded updates and projects
```

### Changing Issue Status

```
1. User triggers status change (e.g., BACKLOG → PROGRESS)
2. Create IssueUpdate (issue_id, author_id, status_type=PROGRESS, comment)
3. Optionally assign responsibles via IssueUpdateResponsible
4. Frontend re-fetches Issue.updates to show new status
```

## Cross-References

- **Detailed entities**: [[Entities/User]], [[Entities/Project]], [[Entities/Issue]], [[Entities/IssueUpdate]]
- **Concepts**: [[Concepts/Authentication]], [[Concepts/Permissions]]
- **Mentioned in**: [[Architecture/Project-Overview]]

## Open Questions

- Why IssueProject (M:N) instead of Issue.project_id (1:N)? Is multi-project assignment actually used?
- CompanyUser vs User.primary_company_id: Redundant? Should users be member-only (no primary)?
- Cascade deletes: What happens when Company deleted? Projects orphaned or cascaded?
- RefreshToken entity: Where is it used? (Not seen in reviewed code - Keycloak integration artifact?)
- IssueResponsible vs Issue.assignee_id: Intended usage distinction unclear - both assign users to issues.

## Changelog

- **2026-04-29**: Initial wiki page synthesizing relationships from backend/src/entities/
