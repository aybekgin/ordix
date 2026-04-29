# User

**Type**: Entity
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [backend/src/entities/User.ts, wiki/raw/KEYCLOAK_SUMMARY.md]
**Related**: [[Entities/Company]] [[Concepts/Authentication]] [[Entities/Project]]

---

## Summary

User represents authenticated accounts in Ordix. Users belong to companies and can manage projects. Authentication is hybrid: local password auth for legacy support + Keycloak SSO for new deployments. The `keycloak_id` field maintains sync between Ordix's local user records and Keycloak's identity store.

## Schema

```typescript
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  account: string;  // username for login

  @Column({ type: 'varchar', length: 255 })
  password: string;  // bcrypt hash (legacy auth)

  @Column({ type: 'varchar', length: 255, nullable: true, unique: true })
  keycloak_id: string | null;  // External identity (Keycloak)

  @Column({ type: 'uuid', nullable: true })
  primary_company_id: string | null;

  @ManyToOne(() => Company, { nullable: true })
  @JoinColumn({ name: 'primary_company_id' })
  primaryCompany: Company | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  deleted_at: Date | null;  // Soft delete support
}
```

## Fields Explained

- **id**: UUID primary key
- **name**: Display name
- **email**: Unique email (used for contact/Keycloak sync)
- **account**: Unique username for login (separate from email)
- **password**: bcrypt hash - used only for legacy local auth, nullable when Keycloak-only
- **keycloak_id**: Maps to Keycloak user ID. When set, indicates user authenticated via Keycloak
- **primary_company_id**: User's main company (can be member of multiple via CompanyUser join)
- **deleted_at**: Soft delete timestamp (user not truly deleted, just marked)

## Relationships

- **BelongsTo**: Company (via `primary_company_id`) - user's main company
- **HasMany**: CompanyUser (implied, not explicit in entity) - multi-company membership
- **HasMany**: Project (as manager via `Project.manager_id`)
- **HasMany**: Issue (as assignee via `Issue.assignee_id`)
- **HasMany**: IssueUpdate (as author via `IssueUpdate.author_id`)

## Business Rules

1. **Unique constraints**: email, account, keycloak_id must be unique
2. **Hybrid auth**: If `keycloak_id` is set, user authenticates via Keycloak; else local password
3. **Soft delete**: Users are never hard-deleted (sets `deleted_at` instead)
4. **Company affiliation**: User must have `primary_company_id` (nullable in schema, but enforced in business logic)

## Where Used

**Services**:
- `userService.ts` - CRUD operations
- `authService.ts` - authentication, Keycloak sync

**Routes**:
- `GET /api/users` - list users (filtered by company)
- `GET /api/users/:id` - get user by ID
- `POST /api/users` - create user (typically via Keycloak auto-provision)
- `PUT /api/users/:id` - update user
- `DELETE /api/users/:id` - soft delete

**Frontend**:
- `stores/userStore.ts` - user cache
- `hooks/useUsers.ts` - React Query hooks
- User picker components across app

## Authentication Integration

See [[Concepts/Authentication]] for full flow.

**Keycloak users**:
1. User logs in via Keycloak
2. Backend receives JWT with `sub` claim (Keycloak user ID)
3. System looks up User by `keycloak_id = sub`
4. If not found, auto-creates User record with Keycloak data

**Legacy users** (pre-Keycloak migration):
1. User logs in with account + password
2. Backend validates bcrypt hash
3. Returns session token

## Cross-References

- **Used by**: [[Entities/Project]] (manager), [[Entities/Issue]] (assignee), [[Entities/IssueUpdate]] (author)
- **Uses**: [[Entities/Company]] (primary company)
- **Mentioned in**: [[Architecture/Project-Overview]], [[Concepts/Authentication]]

## Open Questions

- Should `password` field be nullable to enforce Keycloak-only auth for new users?
- How to handle Keycloak user deletion (orphan `keycloak_id`)? Currently no webhook/sync mechanism.
- `account` vs `email`: Why separate fields? Could unify to reduce confusion.
- Soft delete via `deleted_at` exists but no cleanup job - deleted users accumulate indefinitely.

## Changelog

- **2026-04-29**: Initial wiki page created from backend/src/entities/User.ts
