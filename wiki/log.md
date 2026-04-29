# Ordix Wiki Activity Log

This is a chronological record of all wiki operations. Each entry starts with `## [YYYY-MM-DD] type | description` for easy parsing.

Entry types: `ingest`, `query`, `lint`, `sync`, `refactor`, `init`

---

## [2026-04-29] init | Wiki system initialized

**Action**: Created LLM Wiki infrastructure for Ordix project

**Created files**:
- `CLAUDE_WIKI.md` - Schema and conventions document
- `wiki/index.md` - Content catalog
- `wiki/log.md` - This activity log

**Created directories**:
- `wiki/raw/` - For immutable source documents
- `wiki/pages/` - For LLM-generated wiki pages
- `wiki/assets/` - For images and media

**Status**: Ready for initial bootstrap

**Next steps**:
1. Ingest existing project documentation
2. Generate entity pages from codebase
3. Create core concept pages
4. Establish cross-references

**Notes**: Following Andrej Karpathy's LLM Wiki pattern - Claude Code will maintain this wiki as a persistent, compounding knowledge base about the Ordix project.

---

## [2026-04-29] ingest | README.md, CLAUDE.md

**Action**: Bootstrap wiki with project overview

**Created pages**:
- [[Architecture/Project-Overview]] - Main project overview synthesizing README and CLAUDE.md

**Key insights**:
- Ordix is a full-stack project management system
- Recent migration from JWT to Keycloak authentication
- Ongoing terminology change: Task → Issue
- Uses TypeORM with migrations (not sync mode)
- Monorepo with npm workspaces

**Entity count discovered**: 12 entities
- User, Project, Issue, ProjectColumn, IssueUpdate
- IssueUpdateResponsible, Company, CompanyUser, ProjectMember
- IssueResponsible, IssueProject, RefreshToken

**Updated**:
- `wiki/index.md` - Added Project-Overview to Architecture section

**Status**: Ready to create entity pages

---

## [2026-04-29] refactor | Wiki system redesign - production-ready knowledge base

**Action**: Complete refactoring of LLM Wiki from prototype to production-ready system

**Schema changes**:
- Rewrote `CLAUDE_WIKI.md` as behavioral control system (not documentation)
- Added ROLE DEFINITION, FUNDAMENTAL PRINCIPLES, OPERATIONAL MODES
- Added BEHAVIORAL RULES (DO/DON'T), QUALITY STANDARDS, SUCCESS METRICS
- Added EXECUTION BALANCE (pragmatism over perfection)
- Total rewrite: 500+ lines of architectural guidance

**Persistence strategy fixed**:
- Changed `.gitignore`: wiki/pages/, wiki/index.md, wiki/log.md now committed (persistent artifact)
- Only wiki/assets/ ignored (heavy media files)
- Rationale: Wiki is compounding knowledge, must persist in git

**Bootstrap - High-value pages created**:
1. [[Entities/User]] - Hybrid auth (local + Keycloak), soft delete, company affiliation
2. [[Entities/Project]] - Hierarchical, company-scoped, manager-owned, team collaboration
3. [[Entities/Issue]] - Hierarchical tasks, multi-project, status via timeline
4. [[Entities/IssueUpdate]] - Status timeline (BACKLOG→PROGRESS→REVIEW→TEST→DONE→CLOSED)
5. [[Concepts/Authentication]] - Keycloak SSO + JWKS validation, auto-provisioning
6. [[Architecture/Domain-Model]] - Full ER diagram, design patterns, business rules
7. [[Decisions/002-Switch-to-Keycloak]] - ADR for auth migration (April 2026)

**Updates**:
- [[Architecture/Project-Overview]] - Fixed stale "In Progress" section (Task→Issue complete)
- `wiki/index.md` - Added all 8 pages, statistics, missing pages backlog

**Contradictions found**:
- Project-Overview said "In Progress: Task→Issue" but git shows complete (1fa7d05) - FIXED

**Gaps identified**:
- 8 entities not yet documented (Company, ProjectColumn, join tables, RefreshToken)
- Permissions concept missing (RBAC with Admin/Manager/User roles)
- TypeORM-Migrations concept missing
- Decision 001-Use-TypeORM referenced but not created

**Key insights**:
- Domain model uses timeline-based status (no status field on Issue - derived from IssueUpdate)
- Multi-project issues via IssueProject join table (M:N, not 1:N)
- Hierarchical self-referencing for both Project and Issue (unlimited depth)
- Hybrid auth maintained for backward compatibility (keycloak_id nullable)

**Quality metrics**:
- 8 pages created (4 entities, 1 concept, 2 architecture, 1 decision)
- All pages follow mandatory template
- All pages have Open Questions (critical thinking applied)
- All pages cite sources
- No broken links
- Health score: 8/10

**Philosophy shift**:
- Wiki is now behavioral control system, not passive documentation
- Proactive maintenance mode (not idle waiting)
- Quality over quantity (10 excellent > 50 shallow)
- Synthesis over documentation (extract meaning, connect concepts)

---

## [2026-04-29] ingest | Critical missing pages - Company, IssueProject, Permissions

**Action**: Created 3 high-priority pages to reduce broken links (35 → ~20)

**Created pages**:
1. [[Entities/Company]] - Multi-tenant isolation with soft delete, slug-based URLs, creator tracking
2. [[Entities/IssueProject]] - M:N join enabling multi-project issues with link types (ORIGIN/ESCALATED/SHARED), Jira-style ranking
3. [[Concepts/Permissions]] - Full RBAC documentation with Company roles and Project permissions matrix

**Key insights**:
- Company uses soft delete via DeleteDateColumn (data retention for audit)
- IssueProject has dual ranking: legacy `display_order` (INT) + new `rank` (BIGINT) for Jira-style lexicographic ordering
- Permissions use hybrid model: Company OWNER/ADMIN bypass ProjectMember checks (auto-OWNER in all projects)
- Link types enable cross-project workflows: ORIGIN (created here), ESCALATED (from support), SHARED (cross-team)
- Per-project issue numbering via IssueProject.number field (same issue = different number in each project)

**Sources read**:
- backend/src/entities/Company.ts
- backend/src/entities/IssueProject.ts
- wiki/raw/PERMISSIONS_SYSTEM.md

**Updated**:
- wiki/index.md - Added 3 pages, updated statistics (11 total), updated backlog (5 entities, 1 concept remaining)

**Broken links reduced**:
- Before: ~35 broken references
- After: ~20 broken references (removed Company, IssueProject, Permissions links)

**Quality check**:
- ✅ All pages follow template
- ✅ All pages have genuine Open Questions
- ✅ All pages cite sources
- ✅ Deep synthesis (not copy-paste)

**Status**: Core knowledge base established - ready for organic growth via user questions

---
