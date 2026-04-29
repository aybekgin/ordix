# Issue

**Type**: Entity
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [backend/src/entities/Issue.ts, git log]
**Related**: [[Entities/User]] [[Entities/Project]] [[Entities/IssueUpdate]] [[Entities/IssueResponsible]]

---

## Summary

Issue represents a task or work item in Ordix. Issues are hierarchical (can have sub-issues), belong to projects via many-to-many relationship, have assignees, and track status via [[Entities/IssueUpdate]] timeline. Formerly called "Task" - renamed in April 2026 for better alignment with project management terminology.

## Schema

```typescript
@Entity('issues')
export class Issue {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'date', nullable: true })
  due_date: string | null;  // Deadline (date only, no time)

  @Column({ type: 'uuid', nullable: true })
  assignee_id: string | null;  // Primary responsible user

  @Column({ type: 'uuid', nullable: true })
  parent_id: string | null;  // Hierarchical issues

  @Column({ type: 'int', nullable: true })
  number: number | null;  // Issue number within project (e.g., 42 for "ORDIX-42")

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'assignee_id' })
  assignee: User | null;

  @ManyToOne(() => Issue, (issue) => issue.children, {
    eager: false,
    onDelete: 'SET NULL'  // When parent deleted, orphan children (set parent_id = null)
  })
  @JoinColumn({ name: 'parent_id' })
  parent: Issue | null;

  @OneToMany(() => Issue, (issue) => issue.parent)
  children: Issue[];

  @OneToMany(() => IssueUpdate, (update) => update.issue)
  updates: IssueUpdate[];  // Status timeline

  @OneToMany(() => IssueResponsible, (responsible) => responsible.issue)
  responsibles: IssueResponsible[];  // Additional responsible users (beyond assignee)

  @OneToMany(() => IssueProject, (issueProject) => issueProject.issue)
  projectLinks: IssueProject[];  // Many-to-many with Projects

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
```

## Fields Explained

- **id**: UUID primary key
- **name**: Issue title/summary
- **due_date**: Deadline (date only, stored as string 'YYYY-MM-DD')
- **assignee_id**: Primary person responsible (single user)
- **parent_id**: Parent issue for hierarchical breakdown (sub-tasks), orphaned when parent deleted
- **number**: Sequential number within project scope (used for human-readable IDs like "ORDIX-42")

## Relationships

- **BelongsTo**: User (assignee) - primary responsible person
- **BelongsTo**: Issue (parent) - self-referential for hierarchy
- **HasMany**: Issue (children) - sub-issues/sub-tasks
- **HasMany**: IssueUpdate (updates) - status change timeline with comments
- **HasMany**: IssueResponsible (responsibles) - additional responsible users (many-to-many via join table)
- **HasMany**: IssueProject (projectLinks) - links to projects (many-to-many)

## Business Rules

1. **Hierarchy**: Issues can nest (parent-child), enabling task breakdown (Epic → Story → Sub-task pattern)
2. **Hierarchical depth**: Max 100 levels enforced by database trigger (prevents infinite loops)
3. **Cycle prevention**: Database trigger prevents circular parent references (A → B → A)
4. **Parent deletion**: When parent deleted, children are orphaned (parent_id set to NULL, not cascaded)
5. **Single assignee**: One primary assignee, but additional responsibles tracked via IssueResponsible join
6. **Multi-project**: Issue can belong to multiple projects via IssueProject (e.g., cross-team tasks)
7. **Status tracking**: No status field on Issue - status tracked via IssueUpdate timeline (latest update = current status)
8. **Numbering**: `number` field populated per-project (ORDIX-1, ORDIX-2, etc.) - generation logic in issueService

## Hierarchy Pattern

Issues support arbitrary nesting:

```
Issue: Implement Auth System (parent_id: null)
  ├─ Issue: Setup Keycloak (parent_id: Auth.id)
  │   ├─ Issue: Configure realm (parent_id: Setup.id)
  │   └─ Issue: Create clients (parent_id: Setup.id)
  └─ Issue: Frontend Integration (parent_id: Auth.id)
```

Typical patterns:
- **Epic** (top-level) → **Story** (feature) → **Sub-task** (implementation detail)
- **Phase 1** → **Task** → **Sub-task**

## Status Model

Issue itself has **no status field**. Status is derived from [[Entities/IssueUpdate]]:

- Each IssueUpdate has `status_type` enum (BACKLOG, PROGRESS, REVIEW, DONE, CLOSED, etc.)
- Latest IssueUpdate with non-null `status_type` = current issue status
- This creates audit trail: "Who changed status, when, why (comment)"

See [[Entities/IssueUpdate]] for status enum values and flow.

## Where Used

**Services**:
- `issueService.ts` - CRUD, hierarchy management, status derivation
- `issueUpdateService.ts` - creating updates (status changes, comments)

**Routes**:
- ~~`GET /api/issues`~~ - **REMOVED** (security risk - exposed all issues without company filtering)
- `GET /api/issues/project/:projectId/with-updates` - list issues scoped to project
- `GET /api/issues/:id` - get issue with hierarchy and updates
- `POST /api/issues` - create issue
- `PUT /api/issues/:id` - update issue (name, assignee, due_date)
- `DELETE /api/issues/:id` - delete issue (orphans children)

**Frontend**:
- Issue table (IssueTableContainer, IssueTableRow)
- Kanban board (grouped by status)
- Issue detail view
- Hierarchy tree view

## Cross-References

- **Used by**: [[Entities/IssueUpdate]] (status timeline), [[Entities/IssueResponsible]] (team responsibility)
- **Uses**: [[Entities/User]] (assignee), [[Entities/Project]] (via IssueProject)
- **Mentioned in**: [[Architecture/Project-Overview]], [[Architecture/Domain-Model]]

## Open Questions

- Why `due_date` as string instead of Date? Timezone confusion or intentional date-only storage?
- `number` field: How is uniqueness enforced within project scope? (Currently nullable - should it be required?)
- ~~Deleting parent issue: Cascade to children or orphan them?~~ **RESOLVED**: Orphaned (parent_id = NULL, migration 1735560000000)
- ~~Max hierarchy depth: Should there be a limit?~~ **RESOLVED**: Max 100 levels enforced by DB trigger (migration 1735560000000)
- Why both `assignee_id` (single) AND `responsibles` (many)? Historical reason or intentional design?

## Changelog

- **2026-04-29**: Critical fixes applied:
  - Added onDelete: SET NULL to parent relation (migration 1735560000000)
  - Added cycle prevention trigger (max 100 levels)
  - Removed insecure GET /api/issues endpoint
- **2026-04-29**: Initial wiki page created from backend/src/entities/Issue.ts
- **2026-04-29**: Renamed from "Task" to "Issue" (git commit 1fa7d05)
