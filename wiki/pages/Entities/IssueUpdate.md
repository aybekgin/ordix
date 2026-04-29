# IssueUpdate

**Type**: Entity
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [backend/src/entities/IssueUpdate.ts, git log]
**Related**: [[Entities/Issue]] [[Entities/User]] [[Entities/IssueUpdateResponsible]]

---

## Summary

IssueUpdate represents a timeline entry for an issue: status changes, comments, due date adjustments. Each update is authored by a user and can assign responsibility to other users via [[Entities/IssueUpdateResponsible]]. The latest update with non-null status determines the issue's current status. Formerly called "TaskStatusUpdate" - renamed in April 2026 alongside Task→Issue migration.

## Schema

```typescript
export enum StatusType {
  CLOSED = 'CLOSED',      // Закрыто
  FROZEN = 'FROZEN',      // Заморожено
  DONE = 'DONE',          // Исполнено
  REVIEW = 'REVIEW',      // На ревью
  TEST = 'TEST',          // На тесте
  PROGRESS = 'PROGRESS',  // В работе
  BACKLOG = 'BACKLOG',    // Бэклог
}

@Entity('issue_updates')
export class IssueUpdate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  issue_id: string;

  @Column({ type: 'uuid' })
  author_id: string;  // Who created this update

  @Column({ type: 'text' })
  comment: string;  // Required comment explaining the update

  @Column({ type: 'date', nullable: true })
  due_date: string | null;  // Optionally update issue due date

  @Column({ type: 'enum', enum: StatusType, nullable: true })
  status_type: StatusType | null;  // Optionally change status

  @ManyToOne(() => Issue, (issue) => issue.updates, { eager: true })
  @JoinColumn({ name: 'issue_id' })
  issue: Issue;  // Eager loaded for convenience

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'author_id' })
  author: User;  // Eager loaded for display

  @OneToMany(
    () => IssueUpdateResponsible,
    (responsible) => responsible.issueUpdate,
    { cascade: true }
  )
  responsibles?: IssueUpdateResponsible[];  // Assign users to this update

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
```

## Fields Explained

- **id**: UUID primary key
- **issue_id**: Which issue this update belongs to
- **author_id**: User who created this update (logged-in user at time of creation)
- **comment**: Required text explaining what changed, why, or progress note
- **due_date**: If set, updates the issue's due_date (optional - only when changing deadline)
- **status_type**: If set, changes issue status (optional - can be comment-only update)

## Status Flow

StatusType enum defines the workflow:

```
BACKLOG → PROGRESS → REVIEW → TEST → DONE → CLOSED
              ↓
            FROZEN
```

**Typical flow**:
1. Issue created → first update sets BACKLOG
2. Work starts → update with PROGRESS + comment
3. Code ready → update with REVIEW + comment
4. In QA → update with TEST + comment
5. Verified → update with DONE + comment
6. Archived → update with CLOSED + comment

**Special**:
- **FROZEN**: Work paused/blocked (can resume to any state)
- Transitions are not enforced - any status can change to any other status

## Business Rules

1. **Comment required**: Every update must have a comment (explains audit trail)
2. **Status optional**: Update can be comment-only (no status change)
3. **Current status derivation**: Latest IssueUpdate with non-null `status_type` = issue's current status
4. **Cascading responsibles**: When update created, can assign `responsibles` (cascade insert/delete)
5. **Immutable updates**: Once created, updates are not edited (append-only log)

## Relationships

- **BelongsTo**: Issue (issue) - eager loaded
- **BelongsTo**: User (author) - eager loaded
- **HasMany**: IssueUpdateResponsible (responsibles) - cascade enabled

## Where Used

**Services**:
- `issueUpdateService.ts` (formerly taskStatusService) - create updates, assign responsibles
- `issueService.ts` - query latest status from updates

**Routes**:
- `POST /api/issue-updates` (formerly /task-status) - create update
- `PUT /api/issue-updates/:id` - update status_type or responsibles
- `GET /api/issue-updates?issue_id=X` - get update timeline for issue

**Frontend**:
- IssueTableRow - displays latest status, handles status changes
- Status dropdown - triggers update creation
- Comment form - creates comment-only updates

## Eager Loading Strategy

Both `issue` and `author` are eager loaded:
- **Why**: Every update display needs author name and issue context
- **Trade-off**: N+1 query prevention vs. memory overhead
- **Impact**: Loading 100 updates = 1 query (not 101 queries for relations)

## Cross-References

- **Used by**: [[Entities/Issue]] (status derivation)
- **Uses**: [[Entities/User]] (author), [[Entities/IssueUpdateResponsible]] (responsibility assignment)
- **Mentioned in**: [[Architecture/Project-Overview]], [[Concepts/Issue-Workflow]]

## Open Questions

- Why is `comment` required? Sometimes status change is self-explanatory (e.g., DONE).
- Should updates be editable? Currently immutable - typos can't be fixed.
- `due_date` on update: Why not just update Issue.due_date directly? Historical tracking?
- Status transitions: Should there be validation (can't go CLOSED → BACKLOG)? Currently free-form.
- Eager loading both relations: Performance cost at scale (1000+ updates on one issue)?
- Why `responsibles` nullable/optional? Is it ever used? Or legacy field?

## Changelog

- **2026-04-29**: Initial wiki page created from backend/src/entities/IssueUpdate.ts
- **2026-04-29**: Renamed from "TaskStatusUpdate" to "IssueUpdate" (git commit 1fa7d05, migration 1776360000000)
