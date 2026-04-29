# Permissions

**Type**: Concept
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [wiki/raw/PERMISSIONS_SYSTEM.md, backend/src/middleware/keycloakAuthMiddleware.ts]
**Related**: [[Entities/Company]] [[Entities/CompanyUser]] [[Entities/ProjectMember]] [[Concepts/Authentication]]

---

## Summary

Ordix implements Role-Based Access Control (RBAC) with multi-tenancy via Companies. Two-level hierarchy: Company roles (OWNER/ADMIN/MEMBER/VIEWER) control company-wide access, Project permissions (OWNER/EDITOR/CONTRIBUTOR/VIEWER) control project-specific access. Hybrid model: Company OWNER/ADMIN automatically get OWNER permission in all company projects.

## Architecture

### Hierarchy

```
User
 ├─ CompanyUser (role: OWNER|ADMIN|MEMBER|VIEWER)
 │   └─ Company
 │       └─ Projects
 │           ├─ ProjectMember (permission: OWNER|EDITOR|CONTRIBUTOR|VIEWER)
 │           └─ Issues
```

**Two levels of access control**:
1. **Company Level**: User's role in company (via CompanyUser join)
2. **Project Level**: User's permission in project (via ProjectMember join OR inherited from Company role)

## Company-Level Roles

**Defined in**: CompanyUser entity (enum)

### OWNER

**Who**: User who created the company (creator) + users promoted to OWNER

**Company permissions**:
- ✅ Full control: Edit company, **delete company**
- ✅ Manage users: Add, remove, change roles
- ✅ View all company data

**Project permissions** (automatic):
- ✅ OWNER permission in **all company projects** (no ProjectMember record needed)
- ✅ Manage project members in any project

**Use case**: Company founder, CEO, co-founders

---

### ADMIN

**Who**: Administrators appointed by OWNER

**Company permissions**:
- ✅ Edit company (name, settings)
- ❌ **Cannot delete company** (only OWNER can)
- ✅ Manage users: Add, remove, change roles
- ✅ View all company data

**Project permissions** (automatic):
- ✅ OWNER permission in **all company projects**
- ✅ Manage project members in any project

**Use case**: CTO, Operations Manager, HR lead

**Difference from OWNER**: Cannot delete company

---

### MEMBER

**Who**: Regular employees, contributors

**Company permissions**:
- ✅ View all company projects (read-only by default)
- ✅ Create new projects in company
- ❌ Cannot edit company settings
- ❌ Cannot manage company users

**Project permissions**:
- ⚠️ **No automatic project access**
- Must be explicitly added to project via ProjectMember
- Can be assigned any project permission (OWNER/EDITOR/CONTRIBUTOR/VIEWER)

**Use case**: Developers, designers, project managers

---

### VIEWER

**Who**: Read-only observers (stakeholders, clients, auditors)

**Company permissions**:
- ✅ View all company projects
- ❌ Cannot create projects
- ❌ Cannot edit anything

**Project permissions**:
- ⚠️ **No automatic project access** (can be added via ProjectMember)
- Typically assigned VIEWER permission in projects

**Use case**: External consultants, board members, compliance auditors

---

## Project-Level Permissions

**Defined in**: ProjectMember entity (enum)

### Hybrid Access Model

**Key rule**: Company OWNER/ADMIN bypass ProjectMember checks.

```typescript
// Access logic pseudocode:
function canAccessProject(user, project) {
  const companyRole = user.companyRole(project.company);

  if (companyRole === 'OWNER' || companyRole === 'ADMIN') {
    return 'OWNER';  // Full access, no ProjectMember needed
  }

  const projectMember = ProjectMember.find(user, project);
  if (!projectMember) {
    return null;  // No access
  }

  return projectMember.permission;  // OWNER|EDITOR|CONTRIBUTOR|VIEWER
}
```

---

### OWNER (Project)

**Who**: User who created the project (initially) + users promoted to OWNER

**Permissions**:
- ✅ Edit project (name, description, settings)
- ✅ **Delete project**
- ✅ Manage project members (add, remove, change permissions)
- ✅ Create/edit/delete issues
- ✅ Add comments to issues

**Use case**: Project lead, project manager

---

### EDITOR

**Who**: Core contributors, lead developers

**Permissions**:
- ✅ Edit project (name, description)
- ✅ Manage project members
- ✅ Create/edit/delete issues
- ✅ Add comments
- ❌ **Cannot delete project** (only OWNER can)

**Use case**: Senior developers, tech leads

---

### CONTRIBUTOR

**Who**: Regular contributors, developers

**Permissions**:
- ✅ Create issues
- ✅ Edit **own issues** (created by them)
- ✅ Add comments
- ❌ Cannot edit project
- ❌ Cannot manage members
- ❌ Cannot edit others' issues

**Use case**: Junior developers, external contractors

---

### VIEWER (Project)

**Who**: Observers, stakeholders

**Permissions**:
- ✅ View project and all issues
- ❌ No edits allowed

**Use case**: QA observers, client stakeholders

---

## Permission Checks

### Backend Middleware

**File**: `backend/src/middleware/keycloakAuthMiddleware.ts`

**Pattern**:
```typescript
// 1. Extract user from JWT
const user = req.user;

// 2. Check company role
const companyRole = await getCompanyRole(user.id, companyId);

// 3. For company-level operations:
if (companyRole !== 'OWNER' && companyRole !== 'ADMIN') {
  throw ForbiddenError();
}

// 4. For project-level operations:
const projectPermission = await getProjectPermission(user.id, projectId);
if (!['OWNER', 'EDITOR'].includes(projectPermission)) {
  throw ForbiddenError();
}
```

**Middleware files**:
- `authMiddleware.ts` - JWT validation
- `companyMiddleware.ts` - Company role checks
- `projectMiddleware.ts` - Project permission checks

---

### Frontend Components

**Component**: `PermissionGate.tsx`

**Usage**:
```tsx
<PermissionGate
  companyRole="OWNER"  // Required company role
  projectPermission="EDITOR"  // Required project permission
  fallback={<AccessDenied />}
>
  <DeleteProjectButton />
</PermissionGate>
```

**Hook**: `usePermissions()`

```typescript
const { hasCompanyRole, hasProjectPermission } = usePermissions();

if (hasCompanyRole('OWNER')) {
  // Show company settings
}

if (hasProjectPermission(projectId, 'EDITOR')) {
  // Show edit button
}
```

---

## Permission Matrix

### Company Operations

| Operation | OWNER | ADMIN | MEMBER | VIEWER |
|-----------|-------|-------|--------|--------|
| View company | ✅ | ✅ | ✅ | ✅ |
| Edit company | ✅ | ✅ | ❌ | ❌ |
| Delete company | ✅ | ❌ | ❌ | ❌ |
| Manage users | ✅ | ✅ | ❌ | ❌ |
| View all projects | ✅ | ✅ | ✅ | ✅ |
| Create projects | ✅ | ✅ | ✅ | ❌ |

---

### Project Operations

| Operation | Company OWNER/ADMIN | Project OWNER | EDITOR | CONTRIBUTOR | VIEWER |
|-----------|---------------------|---------------|--------|-------------|--------|
| View project | ✅ | ✅ | ✅ | ✅ | ✅ |
| Edit project | ✅ | ✅ | ✅ | ❌ | ❌ |
| Delete project | ✅ | ✅ | ❌ | ❌ | ❌ |
| Manage members | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create issues | ✅ | ✅ | ✅ | ✅ | ❌ |
| Edit any issue | ✅ | ✅ | ✅ | ❌* | ❌ |
| Add comments | ✅ | ✅ | ✅ | ✅ | ❌ |

*CONTRIBUTOR can edit only **own** issues

---

## Multi-Tenancy Isolation

**Company as boundary**: Users in Company A cannot see data from Company B.

**Enforcement**:
1. **Backend**: All queries include `WHERE company_id = :userCompanyId`
2. **Middleware**: `companyMiddleware` injects company filter
3. **API**: Routes scoped to user's companies

**User with multiple companies**:
- User can be member of Company A (OWNER) and Company B (VIEWER)
- Frontend shows company selector
- Switching company changes API query context

---

## Role Assignment Flow

### Company Role Assignment

1. **Company creation**: Creator becomes OWNER (automatic via CompanyUser)
2. **Invite user**:
   ```
   POST /api/companies/:id/users
   { email: "user@example.com", role: "MEMBER" }
   ```
3. **System creates**: CompanyUser record linking user to company with role
4. **User can access**: All company projects per role permissions

---

### Project Permission Assignment

1. **Project creation**: Creator becomes OWNER (automatic via ProjectMember)
2. **Add member**:
   ```
   POST /api/projects/:id/members
   { userId: "uuid", permission: "EDITOR" }
   ```
3. **System creates**: ProjectMember record
4. **User can access**: Project per permission level

**Note**: Company OWNER/ADMIN don't need ProjectMember record (automatic OWNER permission)

---

## Cross-References

- **Entities**: [[Entities/Company]], [[Entities/CompanyUser]], [[Entities/ProjectMember]]
- **Related**: [[Concepts/Authentication]] (JWT roles extraction)
- **Mentioned in**: [[Architecture/Domain-Model]], [[Entities/User]]

---

## Open Questions

- Can a user be OWNER in one company and VIEWER in another? (Yes, via separate CompanyUser records - but is this UX confusing?)
- Company OWNER/ADMIN auto-OWNER in projects: Can they voluntarily downgrade to VIEWER in specific project? (Currently no - always OWNER)
- Project deletion: Does it require Company OWNER approval or Project OWNER alone? (Currently Project OWNER can delete - risky?)
- CompanyUser role changes: Who can change OWNER to ADMIN? (Only other OWNERs? Or self-demotion allowed?)
- CONTRIBUTOR editing own issues: How is "own" determined? (Issue.assignee_id? Or IssueUpdate.author_id? Unclear from sources)
- Soft-deleted companies: Do permissions still apply? (Users lose access or retain for audit?)

---

## Changelog

- **2026-04-29**: Wiki page created from PERMISSIONS_SYSTEM.md and middleware code
