# IssueProject

**Type**: Entity
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [backend/src/entities/IssueProject.ts]
**Related**: [[Entities/Issue]] [[Entities/Project]] [[Architecture/Domain-Model]]

---

## Summary

IssueProject is the join table enabling many-to-many relationship between Issues and Projects. Unlike typical 1:N (issue belongs to one project), this allows one issue to belong to multiple projects simultaneously. It tracks link type (ORIGIN/ESCALATED/SHARED), ordering via rank field (Jira-style BIGINT), and per-project issue numbering.

## Schema

```typescript
export enum IssueLinkType {
  ORIGIN = 'ORIGIN',        // Issue created in this project
  ESCALATED = 'ESCALATED',  // Issue escalated from another project
  SHARED = 'SHARED',        // Issue shared/linked to this project
}

@Entity('issue_projects')
@Unique(['issue_id', 'project_id'])
export class IssueProject {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  issue_id: string;

  @Column({ type: 'uuid' })
  project_id: string;

  @Column({
    type: 'enum',
    enum: IssueLinkType,
    default: IssueLinkType.ORIGIN,
  })
  link_type: IssueLinkType;

  @ManyToOne(() => Issue, (issue) => issue.projectLinks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'issue_id' })
  issue: Issue;

  @ManyToOne(() => Project, (project) => project.issueLinks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project: Project;

  @Column({ type: 'integer', default: 0, nullable: true })
  display_order?: number;  // Legacy field for backward compatibility

  @Column({ type: 'bigint', default: 0 })
  rank: number;  // Jira-style ranking for ordering (BIGINT)

  @Column({ type: 'integer', nullable: true })
  number?: number | null;  // Issue number within project scope (e.g., 42 for "PROJ-42")

  @CreateDateColumn()
  created_at: Date;
}
```

## Fields Explained

- **id**: UUID primary key
- **issue_id**: Foreign key to Issue
- **project_id**: Foreign key to Project
- **link_type**: How this issue relates to the project (ORIGIN/ESCALATED/SHARED)
- **rank**: BIGINT for ordering issues within project (Jira-style lexicographic ranking)
- **number**: Sequential issue number within project (e.g., 1, 2, 3... for "PROJ-1", "PROJ-2")
- **display_order**: Legacy integer ordering (kept for backward compatibility, prefer `rank`)

## Unique Constraint

`@Unique(['issue_id', 'project_id'])` enforces: One issue can link to a project only once.

**Prevents**: Duplicate links (same issue added to same project multiple times).

## Link Types

### ORIGIN
**Meaning**: Issue was created in this project.

**Example**: Issue "Fix auth bug" created in "Backend API" project.

**Usage**: Primary project association. One issue typically has exactly one ORIGIN link.

### ESCALATED
**Meaning**: Issue was escalated from another project to this one.

**Example**:
- Issue created in "Support" project (ORIGIN)
- Escalated to "Backend API" project (ESCALATED)

**Use case**: Bug reports escalated from support to engineering.

### SHARED
**Meaning**: Issue is shared/linked to this project for visibility.

**Example**:
- Issue "Update dependencies" created in "Backend API" (ORIGIN)
- Shared to "Frontend App" project (SHARED) because both need same dependency update

**Use case**: Cross-team coordination, related work.

## Ranking System (Jira-style)

**Why BIGINT `rank` instead of integer `display_order`?**

**Jira-style ranking** allows re-ordering without updating all rows:

```
Issue A: rank = 1000
Issue B: rank = 2000
Issue C: rank = 3000

# User moves B between A and C:
Issue B: rank = 1500  // Only one UPDATE, not three
```

**BIGINT** (not INT) allows infinite precision via lexicographic string-based ranking:
- Rank stored as large integer
- Re-ordering computes midpoint: `(rankA + rankC) / 2`
- Never runs out of space (BIGINT is ~9 quintillion)

**`display_order`**: Legacy field, kept for backward compatibility. New code should use `rank`.

## Issue Numbering

**`number` field**: Per-project sequential issue number.

**Example**:
```
Project: "BACKEND" (code: BACK)
  Issue 1 → IssueProject.number = 1 → Display as "BACK-1"
  Issue 2 → IssueProject.number = 2 → Display as "BACK-2"

Project: "FRONTEND" (code: FRONT)
  Same Issue 1 (shared) → IssueProject.number = 5 → Display as "FRONT-5"
```

**Key insight**: Same issue can have different numbers in different projects.

**Generation**: Incremented on IssueProject creation via service logic (find MAX(number) + 1 per project).

## Relationships

- **BelongsTo**: Issue (issue) - cascade delete when issue deleted
- **BelongsTo**: Project (project) - cascade delete when project deleted

**Cascade behavior**: Deleting issue or project removes all IssueProject links automatically.

## Business Rules

1. **Unique issue-project pair**: One issue can't be linked to same project twice
2. **One ORIGIN per issue**: Typically enforced in business logic (not DB constraint)
3. **Cascade delete**: Deleting issue or project cleans up join records
4. **Number uniqueness**: `number` is unique within project (enforced in service, not schema)

## Where Used

**Services**:
- `issueService.ts` - Creating issues (creates IssueProject with link_type=ORIGIN)
- `projectService.ts` - Listing project issues (queries via IssueProject)
- `issueProjectService.ts` - Managing cross-project links

**Routes**:
- `POST /api/issues` - Creates issue + IssueProject link to origin project
- `POST /api/issues/:id/projects` - Link existing issue to additional projects (SHARED/ESCALATED)
- `DELETE /api/issues/:id/projects/:projectId` - Unlink issue from project

**Frontend**:
- Issue creation form - selects origin project
- Issue detail view - shows all linked projects
- Project board - displays issues via IssueProject join

## Multi-Project Use Cases

### Use Case 1: Cross-Team Tasks

**Scenario**: "Update API documentation" affects both Backend and Frontend teams.

**Implementation**:
- Create issue in "Backend API" project (ORIGIN)
- Share to "Frontend App" project (SHARED)
- Both teams see issue in their kanban boards

### Use Case 2: Escalations

**Scenario**: Support team receives bug report, escalates to engineering.

**Implementation**:
- Create issue in "Support" project (ORIGIN)
- Escalate to "Backend API" project (ESCALATED)
- Support tracks resolution, engineering works on fix

### Use Case 3: Feature Spanning Projects

**Scenario**: New login flow requires frontend UI + backend API changes.

**Implementation**:
- Create parent issue in "Product" project (ORIGIN)
- Share to "Backend API" (SHARED)
- Share to "Frontend App" (SHARED)
- Unified tracking across projects

## Cross-References

- **Used by**: [[Entities/Issue]] (projectLinks), [[Entities/Project]] (issueLinks)
- **Mentioned in**: [[Architecture/Domain-Model]]

## Open Questions

- Why both `rank` (BIGINT) and `display_order` (INT)? Migration in progress or intentional dual support?
- `link_type=ORIGIN`: Is uniqueness enforced? (One issue, one ORIGIN project?) Currently no DB constraint.
- `number` generation: Race condition risk when multiple issues created simultaneously in same project?
- Cascade delete: Should unlinking from ORIGIN project delete the issue entirely? Currently doesn't.
- `rank` field default 0: How is initial ranking assigned? (Service logic not reviewed)
- Can an issue have zero project links (orphan issue)? Schema allows, business logic prevents?

## Changelog

- **2026-04-29**: Wiki page created from backend/src/entities/IssueProject.ts
