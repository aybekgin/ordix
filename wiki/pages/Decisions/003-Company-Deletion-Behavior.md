# ADR-003: Company Deletion Behavior

**Type**: Decision
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Status**: Accepted
**Sources**: Architecture Review 2026-04-29, backend/src/entities/Company.ts
**Related**: [[Entities/Company]] [[Entities/Project]] [[Concepts/Permissions]]

---

## Context

Company entity uses soft delete (`@DeleteDateColumn deleted_at`), but the cascade behavior for related entities (Projects, CompanyUser) was undefined. This creates ambiguity:

**Problem scenarios:**
1. Admin soft-deletes company → What happens to projects?
2. Projects have `company_id` pointing to deleted company → Are they accessible?
3. Users lose access via CompanyUser → Can projects be recovered?
4. Database has orphaned data without clear ownership

**Current state (before decision):**
- `Company.deleted_at` marks company as deleted
- `Project.company_id` nullable (allows orphaned projects)
- Middleware filters deleted companies (`withDeleted: false`)
- BUT projects physically remain in database
- Users cannot access projects of deleted company
- No clear recovery or cleanup mechanism

---

## Decision

**Chosen approach: SOFT DELETE WITH PROJECT RETENTION**

When a company is soft-deleted (`deleted_at` set):
1. **Company record**: Marked as deleted (soft delete, not physical deletion)
2. **Projects**: Remain in database with `company_id` unchanged
3. **Access control**: Users lose access to projects (middleware filters deleted companies)
4. **Recovery**: Restoring company (`deleted_at = NULL`) restores project access
5. **Hard cleanup**: Separate admin operation required to physically delete company + cascade

---

## Rationale

### Why NOT cascade delete projects?

**Risk of accidental data loss:**
- Company deletion may be accidental (user error, permission mistake)
- Projects contain valuable work (issues, updates, history)
- No "trash bin" mechanism for recovery

**Compliance and audit:**
- Historical data may be legally required
- Soft delete allows audit trail
- Physical deletion should be deliberate, not automatic

### Why NOT prevent deletion?

**Business requirements:**
- Companies may legitimately close/dissolve
- System must support company lifecycle management
- Admins need ability to archive companies

### Why soft delete with retention?

**Balance safety and functionality:**
- ✅ Prevents accidental data loss
- ✅ Allows company restoration
- ✅ Maintains referential integrity
- ✅ Supports audit requirements
- ✅ Physical cleanup is deliberate admin action

---

## Implementation

### Entity Configuration

**Company.ts:**
```typescript
@DeleteDateColumn({ nullable: true })
deleted_at!: Date | null;
```

**Project.ts:**
```typescript
@Column({ type: 'uuid', nullable: true })  // Currently nullable
company_id!: string | null;

@ManyToOne(() => Company, (company) => company.projects, { nullable: true })
// NO onDelete CASCADE - projects survive company soft delete
company!: Company | null;
```

### Middleware Behavior

**companyMiddleware.ts:**
```typescript
const company = await companyRepo.findOne({
  where: { id: companyId },
  withDeleted: false,  // Filters out soft-deleted companies
});
```

**Effect:**
- Soft-deleted company → `findOne` returns null
- Users get 404 "Company not found or has been deleted"
- Projects inaccessible via normal routes

### Recovery Process

**To restore deleted company:**
```typescript
await companyRepo.restore(companyId);
// Sets deleted_at = NULL
// Projects immediately accessible again
```

### Hard Delete Process (Admin Only)

**Future implementation needed:**
```typescript
// Step 1: Verify company is soft-deleted
// Step 2: Archive or delete all projects
// Step 3: Delete CompanyUser records
// Step 4: Physically remove company record

// Requires explicit admin action + confirmation
```

---

## Consequences

### Positive

- ✅ **Data safety**: Accidental deletions recoverable
- ✅ **Audit trail**: Deleted companies remain in database
- ✅ **Simple recovery**: Restore company = restore access
- ✅ **Referential integrity**: No orphaned projects
- ✅ **Compliance**: Historical data preserved

### Negative

- ❌ **Database bloat**: Deleted companies and projects remain
- ❌ **Complexity**: Two-stage deletion (soft → hard)
- ❌ **Confusion**: Projects exist but inaccessible
- ❌ **Manual cleanup**: Requires admin intervention

### Neutral

- ⚠️ **Performance**: Queries may slow with many deleted records (mitigated by `withDeleted: false`)
- ⚠️ **Storage**: Disk space consumed by deleted data (acceptable trade-off for safety)

---

## Alternatives Considered

### Alternative 1: CASCADE DELETE

**Approach**: Delete company → automatically delete all projects

**Rejected because:**
- High risk of data loss
- No recovery mechanism
- Violates principle of data safety
- Conflicts with audit requirements

### Alternative 2: PREVENT DELETE

**Approach**: Cannot delete company if projects exist

**Rejected because:**
- Forces manual project cleanup first
- Poor UX for admins
- Doesn't solve company lifecycle problem
- Still need deletion mechanism eventually

### Alternative 3: TRANSFER TO ARCHIVE COMPANY

**Approach**: Move projects to special "Archived" company

**Rejected because:**
- Adds complexity (archive company management)
- Unclear ownership of archived projects
- Doesn't preserve company context
- Over-engineering for current needs

---

## Open Questions

1. **Hard delete timeline**: When should soft-deleted companies be physically removed?
   - Recommendation: After 90 days + admin confirmation
   - Not implemented yet

2. **Project re-assignment**: Should projects be transferable to other companies?
   - Use case: Company merge, acquisition
   - Not implemented yet

3. **User notifications**: Should users be notified when company deleted?
   - Current: No notification system
   - Future consideration

4. **Billing implications**: Do deleted companies stop billing?
   - Out of scope for current architecture
   - Business logic decision

---

## Migration Impact

**Current schema**: No changes needed for soft delete (already implemented)

**Future migration needed**:
- Add admin route for hard delete
- Add cleanup job for old deleted companies
- Consider index on `deleted_at` for performance

---

## Related Decisions

- See [[Decisions/002-Switch-to-Keycloak]] for authentication context
- See [[Concepts/Permissions]] for company-level access control
- Future ADR needed: "Hard Delete Process and Timeline"

---

## Changelog

- **2026-04-29**: Initial ADR documenting soft delete behavior and project retention policy
