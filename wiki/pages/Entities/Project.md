# Project

**Type**: Entity
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [backend/src/entities/Project.ts]
**Related**: [[Entities/User]] [[Entities/Issue]] [[Entities/Company]] [[Entities/ProjectMember]]

---

## Summary

Project represents a container for issues (tasks). Projects are hierarchical (can have parent/children), belong to companies, and are managed by a single user. Projects support multi-user collaboration via ProjectMember join table.

## Schema

```typescript
@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  code: string;  // Short identifier (e.g., "ORDIX", "FE")

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'uuid' })
  manager_id: string;  // Project owner

  @Column({ type: 'uuid', nullable: true })
  parent_id: string | null;  // Hierarchical projects

  @Column({ type: 'uuid', nullable: false })
  company_id: string;  // Required for multi-tenancy isolation

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'manager_id' })
  manager: User;

  @ManyToOne(() => Company, (company) => company.projects, { nullable: false })
  @JoinColumn({ name: 'company_id' })
  company: Company;

  @ManyToOne(() => Project, (project) => project.children, {
    nullable: true,
    onDelete: 'SET NULL'  // When parent deleted, orphan children (set parent_id = null)
  })
  @JoinColumn({ name: 'parent_id' })
  parent: Project | null;

  @OneToMany(() => Project, (project) => project.parent)
  children: Project[];

  @OneToMany(() => IssueProject, (issueProject) => issueProject.project)
  issueLinks: IssueProject[];  // Many-to-many with Issues

  @OneToMany(() => ProjectMember, (projectMember) => projectMember.project)
  members: ProjectMember[];  // Team members

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
```

## Fields Explained

- **id**: UUID primary key
- **name**: Display name (e.g., "Frontend Refactoring")
- **code**: Short unique identifier (e.g., "FE") - used for issue numbering (FE-123)
- **description**: Optional long-form project description
- **manager_id**: User who owns/manages this project
- **parent_id**: Enables hierarchical project structure (sub-projects), orphaned when parent deleted
- **company_id**: Company that owns this project (REQUIRED - enforces multi-tenancy isolation)

## Relationships

- **BelongsTo**: User (manager) - eager loaded for performance
- **BelongsTo**: Company (company)
- **BelongsTo**: Project (parent) - self-referential for hierarchy
- **HasMany**: Project (children) - sub-projects
- **HasMany**: IssueProject (issueLinks) - many-to-many with Issues
- **HasMany**: ProjectMember (members) - team collaboration

## Business Rules

1. **Unique code**: Project code must be globally unique (used in issue keys like "ORDIX-42")
2. **Manager required**: Every project must have a manager (no orphan projects)
3. **Company required**: Every project must belong to a company (enforced at DB level via NOT NULL constraint)
4. **Hierarchical depth**: Max 50 levels enforced by database trigger (prevents infinite loops)
5. **Cycle prevention**: Database trigger prevents circular parent references (A → B → A)
6. **Parent deletion**: When parent deleted, children are orphaned (parent_id set to NULL, not cascaded)
7. **Company isolation**: Projects belong to companies, users see only their company's projects

## Where Used

**Services**:
- `projectService.ts` - CRUD, hierarchy management
- `issueService.ts` - filtering issues by project

**Routes**:
- `GET /api/projects` - list projects (company-scoped)
- `GET /api/projects/:id` - get project with hierarchy
- `POST /api/projects` - create project
- `PUT /api/projects/:id` - update project
- `DELETE /api/projects/:id` - delete (orphans children, issues remain via IssueProject)

**Frontend**:
- Project selector in issue creation
- Project tree view for navigation
- Dashboard project cards

## Hierarchy Pattern

Projects can nest arbitrarily:

```
Company: Acme Corp
  ├─ Project: Platform (parent_id: null)
  │   ├─ Project: Backend (parent_id: Platform.id)
  │   └─ Project: Frontend (parent_id: Platform.id)
  └─ Project: Marketing (parent_id: null)
```

Used for organizational structure or phase breakdowns (Q1/Q2/Q3 sub-projects).

## Issue Linking

Issues link to projects via **IssueProject** join table (many-to-many):
- One issue can belong to multiple projects (cross-project tasks)
- One project contains many issues

This is different from typical one-to-many. See [[Entities/IssueProject]] for join logic.

## Cross-References

- **Used by**: [[Entities/Issue]] (via IssueProject), [[Entities/ProjectMember]] (team access)
- **Uses**: [[Entities/User]] (manager), [[Entities/Company]] (owner)
- **Mentioned in**: [[Architecture/Project-Overview]], [[Architecture/Domain-Model]]

## Open Questions

- ~~What happens to issues when project is deleted?~~ **RESOLVED**: Issues remain (via IssueProject M:N), children orphaned (parent_id = NULL)
- ~~Hierarchy depth limit - should there be one?~~ **RESOLVED**: Max 50 levels enforced by DB trigger (migration 1735560000000)
- Can a project have `parent_id` from different company? (Cross-company hierarchy - should add validation)
- `code` uniqueness: Global or per-company? Currently global, but should it be scoped to company?
- Why eager load `manager`? Performance trade-off: always loads user even if not needed.

## Changelog

- **2026-04-29**: Critical fixes applied:
  - Made company_id NOT NULL (migration 1735561000000)
  - Added onDelete: SET NULL to parent relation (migration 1735560000000)
  - Added cycle prevention trigger (max 50 levels)
- **2026-04-29**: Initial wiki page created from backend/src/entities/Project.ts
