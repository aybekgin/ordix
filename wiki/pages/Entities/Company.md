# Company

**Type**: Entity
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [backend/src/entities/Company.ts, wiki/raw/PERMISSIONS_SYSTEM.md]
**Related**: [[Entities/User]] [[Entities/Project]] [[Entities/CompanyUser]] [[Concepts/Permissions]]

---

## Summary

Company is the top-level multi-tenancy isolation boundary in Ordix. Each company owns projects, has members with roles (OWNER, ADMIN, MEMBER, VIEWER), and provides data isolation between tenants. Companies support soft delete and are created by a user who becomes the initial owner.

## Schema

```typescript
@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  slug: string;  // URL-friendly unique identifier (e.g., "acme-corp")

  @Column({ type: 'uuid' })
  created_by: string;  // User who created this company

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @DeleteDateColumn({ nullable: true })
  deleted_at: Date | null;  // Soft delete support

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'created_by' })
  creator: User;  // Eager loaded

  @OneToMany(() => CompanyUser, (companyUser) => companyUser.company)
  companyUsers: CompanyUser[];  // Members with roles

  @OneToMany(() => Project, (project) => project.company)
  projects: Project[];  // Company's projects
}
```

## Fields Explained

- **id**: UUID primary key
- **name**: Display name (e.g., "Acme Corporation")
- **slug**: URL-safe unique identifier (e.g., "acme-corp") - used in URLs, API keys
- **created_by**: User who created this company (becomes initial OWNER)
- **deleted_at**: Soft delete timestamp (company not truly deleted, just marked inactive)

## Relationships

- **BelongsTo**: User (creator) - eager loaded for audit trail
- **HasMany**: CompanyUser (companyUsers) - many-to-many with User via join table
- **HasMany**: Project (projects) - all projects owned by this company

## Business Rules

1. **Unique slug**: Globally unique across all companies (enforced by DB constraint)
2. **Creator becomes OWNER**: User who creates company automatically gets OWNER role via CompanyUser
3. **Soft delete**: Companies are never hard-deleted (sets `deleted_at`, data remains for audit/recovery)
4. **Multi-tenancy isolation**: Users see only data from companies they are members of

## Multi-Tenancy Pattern

**Company as isolation boundary**:

```
Company: Acme Corp (slug: acme-corp)
  ├─ CompanyUser (Alice, role: OWNER)
  ├─ CompanyUser (Bob, role: ADMIN)
  ├─ CompanyUser (Charlie, role: MEMBER)
  ├─ Project: Backend API
  ├─ Project: Frontend App
  └─ Project: Mobile App
```

**Query isolation**: All queries filter by `company_id` via middleware to prevent cross-company data leaks.

## Where Used

**Services**:
- `companyService.ts` - CRUD, slug generation, soft delete
- `companyUserService.ts` - Managing members and roles

**Routes**:
- `GET /api/companies` - List companies user is member of
- `GET /api/companies/:id` - Get company details
- `POST /api/companies` - Create company (user becomes OWNER)
- `PUT /api/companies/:id` - Update company (OWNER/ADMIN only)
- `DELETE /api/companies/:id` - Soft delete (OWNER only)

**Middleware**:
- `companyMiddleware.ts` - Injects user's company context, enforces company-scoped queries

**Frontend**:
- CompanySelector component - Switch between companies
- authStore - Tracks current company context

## Role-Based Access

See [[Concepts/Permissions]] for full RBAC model.

**Company-level roles** (via CompanyUser):
- **OWNER**: Full control - manage company, users, all projects
- **ADMIN**: Manage company (can't delete), users, all projects
- **MEMBER**: View all projects, create new projects
- **VIEWER**: Read-only access to all projects

**Hybrid model**: Company OWNER/ADMIN automatically get OWNER permission in all company projects.

## Slug Generation

**Pattern**: Lowercase, hyphenated, unique.

**Example**:
- Name: "Acme Corporation" → slug: "acme-corporation"
- Name: "Tech Startup Inc." → slug: "tech-startup-inc"

**Collision handling**: If slug exists, append number (e.g., "acme-corporation-2")

## Soft Delete Behavior

**When company soft-deleted** (`deleted_at` set):
- Company hidden from user's company list
- Projects remain accessible (for data recovery)
- No new projects can be created
- CompanyUser memberships remain (for audit)

**Recovery**: Set `deleted_at` to `null` to restore.

**Hard delete**: Not implemented (would require cascading Project, Issue, IssueUpdate deletion - data loss risk).

## Cross-References

- **Used by**: [[Entities/Project]] (company_id), [[Entities/CompanyUser]] (membership)
- **Uses**: [[Entities/User]] (creator)
- **Mentioned in**: [[Architecture/Domain-Model]], [[Concepts/Permissions]]

## Open Questions

- Should `slug` be editable or immutable? (Currently no edit API - likely intentional to prevent link breakage)
- How to handle slug conflicts when companies are restored from soft delete?
- Creator field: Is it still relevant after company has multiple OWNERs? (Historical audit or active role?)
- Hard delete vs. soft delete: Should there be a cleanup job for old deleted companies (>1 year)?
- Can creator leave the company? What happens if `created_by` user is deleted?
- Slug length limit (100 chars): Sufficient for long company names?

## Changelog

- **2026-04-29**: Wiki page created from backend/src/entities/Company.ts and PERMISSIONS_SYSTEM.md
