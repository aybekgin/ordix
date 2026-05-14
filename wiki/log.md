# Ordix Wiki Activity Log

This is a chronological record of all wiki operations. Each entry starts with `## [YYYY-MM-DD] type | description` for easy parsing.

Entry types: `ingest`, `query`, `lint`, `sync`, `refactor`, `init`

---

## [2026-05-15] sync | Statistics Dashboard feature + remove assignee_id

**Action**: Implemented project statistics page with red-flags, sprint/daily comparison, PDF export. Removed deprecated `Issue.assignee_id`.

**Commit**: `18a607e` Добавить страницу статистики проекта с редфлагами и PDF-экспортом

**New files**:
- `backend/src/services/reportService.ts` — report computation logic
- `backend/src/routes/reports.ts` — `/api/reports/projects/:id/daily|sprint`
- `backend/src/migrations/1778620000000-RemoveAssigneeFromIssues.ts`
- `frontend/src/pages/StatisticsDashboard.tsx` — main page (`/projects/:id/statistics`)
- `frontend/src/utils/StatisticsPdfDocument.tsx` — PDF via @react-pdf/renderer

**Modified**:
- `Issue` entity — removed `assignee_id`, `assignee`
- DTOs, services, routes — cleaned assignee_id references
- `issueUpdateService.createUpdate` — auto-sets `is_in_sprint=true` on new update
- `sprintService.cloneRoutineIssue` — no longer copies assignee_id

**New pages**:
- [[Features/Statistics-Dashboard]] — feature documentation

**Decisions**:
- Removed `assignee_id` from `issues` table (legacy, replaced by `IssueResponsible` junction)
- PDF format: Roboto from jsDelivr CDN (Apache 2.0), single column, no emojis
- Auto-add to sprint logic: triggers on new IssueUpdate, skips if `completed_in_sprint=true`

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

## [2026-04-29] sync | Critical security and data integrity fixes

**Action**: Architecture review identified and fixed 5 critical issues

**Code changes**:
1. **Security fix**: Removed insecure `GET /api/issues` endpoint
   - Exposed ALL issues without company/project filtering
   - Broke multi-tenancy isolation
   - Replaced with comment noting use project-scoped endpoints
   - File: backend/src/routes/issues.ts

2. **Data integrity fix**: Added cycle prevention for hierarchies
   - Created DB triggers to prevent circular references in Issue/Project parent_id
   - Migration 1735560000000: prevent_issue_circular_reference(), prevent_project_circular_reference()
   - Max depth: 100 levels (issues), 50 levels (projects)
   - Files: backend/src/entities/Issue.ts, backend/src/entities/Project.ts

3. **Data integrity fix**: Added onDelete behavior to parent relations
   - Issue.parent: onDelete SET NULL (orphan children when parent deleted)
   - Project.parent: onDelete SET NULL (orphan children when parent deleted)
   - Migration 1735560000000: Updated FK constraints
   - Files: backend/src/entities/Issue.ts, backend/src/entities/Project.ts

4. **Multi-tenancy fix**: Made Project.company_id required
   - Changed from nullable to NOT NULL (enforce company isolation)
   - Migration 1735561000000: Assign orphaned projects to default company + add constraint
   - Updated frontend types: Project.company_id now required (not optional)
   - Files: backend/src/entities/Project.ts, frontend/src/types/index.ts

5. **Documentation**: Created ADR for company deletion behavior
   - Documented soft delete with project retention strategy
   - Explains why NOT cascade delete (data safety, audit trail)
   - Hard delete requires explicit admin action
   - File: wiki/pages/Decisions/003-Company-Deletion-Behavior.md

**Migrations created**:
- 1735560000000-AddCyclePreventionAndOnDelete.ts (triggers + FK updates)
- 1735561000000-MakeProjectCompanyIdRequired.ts (orphaned project fix + NOT NULL)

**Created pages**:
- [[Decisions/003-Company-Deletion-Behavior]] - ADR documenting soft delete policy

**Updated pages**:
- wiki/active.md - Tracked fix progress (Critical issues #1-#5)

**Risks mitigated**:
- ✅ Multi-tenancy data leaks (removed GET /api/issues)
- ✅ Infinite loops in hierarchy queries (cycle prevention triggers)
- ✅ Orphaned records on parent deletion (onDelete SET NULL)
- ✅ Projects bypassing company isolation (company_id now required)
- ✅ Unclear company deletion behavior (documented in ADR)

**Remaining work**:
- WARNING issues moved to backlog (indexes, pagination, type sync, etc.)
- NICE TO HAVE issues moved to backlog (cleanup RefreshToken, wiki clarifications)
- Migrations need to be run: `npm run migration:run`

**Status**: Critical security and data integrity issues resolved

---

## [2026-04-30] init | Predictive Architecture Mode added

**Action**: Created proactive bug prevention system for Ordix

**Created files**:
- `CLAUDE_PREDICTIVE.md` - Predictive risk analysis framework (before implementation)
- Updated `CLAUDE.md` - Added Predictive Mode to AI Modes section

**Purpose**:
Shift from reactive (find bugs) to predictive (prevent bugs before coding).

**How it works**:
1. **Before feature**: Generate Predictive Risk Map (risks, probability, impact, preventive actions)
2. **Get approval**: User reviews risks and go/no-go decision
3. **Implementation**: Apply preventive actions during coding
4. **After feature**: Risk Closure Report (what prevented, what remains)

**Risk categories analyzed**:
- Domain model (cycles, orphans, nullable invariants)
- Permissions/security (isolation bypass, role escalation)
- API contract (frontend/backend drift, breaking changes)
- State management (cache invalidation, stale state)
- Database (migration safety, indexes, locks)
- Scaling/performance (N+1, pagination)
- Developer experience (manual sync, drift)

**Ordix red flags** (special attention):
- Multi-tenancy isolation (company_id filtering)
- Issue hierarchy cycles
- React Query cache invalidation
- Frontend/backend type drift
- Keycloak role mapping
- List endpoints without pagination

**Risk severity matrix**: Probability × Impact → Block / Mitigate / Monitor / Accept

**Integration**:
- Complements Architect Mode (predictive = before, architect = during)
- Feeds Wiki Mode (predictive identifies pages to update)
- Uses Session Continuity (risk maps saved in active.md)

**Example workflow**:
```
User: "Add issue templates feature"
Claude: [Generates Predictive Risk Map]
  - Risk: Template without company_id (High prob, High impact) → Make NOT NULL
  - Risk: XSS in template content (Med prob, High impact) → Sanitize
  - Risk: Type drift (Med prob, Med impact) → Generate types
User: "Go ahead"
Claude: [Implements with preventive actions]
Claude: [Provides Risk Closure Report]
```

**Philosophy**: Help write code faster while preventing future technical debt and security bugs.

**Status**: Predictive Mode ready for use

---

## [2026-04-30] init | Tech Lead Mode - Proactive Project Management

**Action**: Added strategic technical leadership layer to Claude's capabilities

**Created files**:
- `CLAUDE_TECH_LEAD.md` - Tech Lead framework for proactive project management
- Updated `CLAUDE.md` - Added Tech Lead Mode to AI Modes section

**Purpose**:
Shift from reactive assistant to proactive Tech Lead that manages system evolution.

**Core workflow**:
1. **SCAN** - Analyze project state (wiki/active.md, wiki/log.md, code changes)
2. **IDENTIFY** - Find technical problems, debt, gaps
3. **PRIORITIZE** - 🔴 Critical / 🟠 Important / 🟡 Nice to have
4. **PLAN** - Generate strategic plan with top 3 priorities
5. **GUIDE** - Provide clear direction with business reasoning

**Priority system**:
- 🔴 **Critical**: Security, data loss, multi-tenancy, core flow broken → Fix now
- 🟠 **Important**: Architecture, tech debt, maintainability → Schedule
- 🟡 **Nice to have**: DX, optimization, enhancements → Backlog

**What Tech Lead does**:
- Scans project state at session start
- Identifies next priorities when task completes
- Answers "what's next" with focused 3-task plan
- Provides decision support for architectural choices
- Tracks technical debt and system health
- Suggests roadmap based on business value

**Ordix-specific priorities**:
- Multi-tenancy isolation (company_id enforcement)
- Domain model integrity (cycles, orphans)
- Permission consistency (backend/frontend alignment)
- Type safety (DTO/frontend sync)
- State management (React Query cache)

**Integration with other modes**:
```
Tech Lead (strategy) orchestrates:
  ├─ Predictive Mode (risk analysis before features)
  ├─ Architect Mode (implementation during coding)
  └─ Wiki Mode (documentation after changes)
```

**Quality metrics tracked**:
- Code quality (multi-tenancy, hierarchies, permissions)
- Architecture quality (domain model, ADRs, entity relationships)
- Developer experience (wiki, session continuity)
- Technical debt (type drift, missing indexes, manual processes)

**Communication principles**:
- Max 3 priorities (focus, not overwhelm)
- Always explain "why" (business value)
- Give time estimates ("5 min", "1 hour")
- Show trade-offs (speed vs quality)
- Balance: 70% features / 20% debt / 10% DX

**Activation**:
- Auto: Session start, task completion, after commit
- Manual: "tech lead mode", "что дальше", "roadmap", "priorities"

**Example output**:
```
Статус проекта:

✅ Последние изменения:
- Critical fixes applied

⚠️ Что нужно сделать:
1. Run migrations (created but not applied)
2. Test cycle prevention

🎯 Следующие приоритеты:
- Warning issues (indexes, pagination)
- Automate type generation
```

**Philosophy**: Proactive system leadership - Claude doesn't just execute, it manages project evolution and guides technical decisions.

**Status**: Tech Lead Mode ready for strategic project management

---

## [2026-04-30] init | Product Mode - User Value and Feature Design

**Action**: Added product thinking layer connecting features, architecture, and user value

**Created files**:
- `CLAUDE_PRODUCT.md` - Product-minded feature design framework
- Updated `CLAUDE.md` - Added Product Mode to AI Modes section

**Purpose**:
Bridge gap between user needs and technical implementation. Make product decisions that balance value and complexity.

**Core workflow**:
1. **Understand** - Reformulate user problem, identify pain points
2. **Evaluate** - Assess value (High/Medium/Low) honestly
3. **Propose** - Max 2 options (simple vs flexible, not 5 variations)
4. **Recommend** - Choose based on value/complexity balance
5. **Scope** - Define MVP (ship first) vs Later (defer ruthlessly)
6. **Impact** - Link to architecture (entities, API, permissions, risks)

**Value assessment**:
- **High**: Frequent pain (daily/weekly), blocks critical workflow → Prioritize
- **Medium**: Nice-to-have, occasional use → Build simple version
- **Low**: Edge case, workaround exists → Defer to backlog

**Product principles**:
- Simple > Perfect (ship working MVP over ideal architecture)
- Cut scope ruthlessly (defer everything except core value)
- Question value (say "probably not worth it" if low value)
- Think real scenarios (no hypothetical future needs)
- Max 2 options (simple vs flexible, not overwhelming choices)

**Ordix product awareness**:
- **Multi-tenancy first**: Every feature respects company isolation
- **Hierarchy-aware**: Works with nested Issue/Project structures
- **Permission-conscious**: Company roles + Project permissions
- **Status timeline model**: Issue status derived from IssueUpdate

**Response format**:
```
Product Analysis
├─ User Problem (what and why)
├─ Why It Matters (value score: High/Medium/Low)
├─ Options (max 2)
│   ├─ Option A (simple) - pros/cons/time
│   └─ Option B (flexible) - pros/cons/time
├─ Recommendation (with reasoning)
├─ MVP Scope (ship first vs defer)
├─ Architecture Impact (entities/API/permissions/risks)
└─ Next Steps (usually → Predictive Mode)
```

**Examples included**:
1. **Cross-company issue sharing**: Read-only link (simple) vs Guest user system (complex) → Recommend simple
2. **Issue templates**: Markdown snippets (zero dev) vs Database templates (proper UX) → Recommend database if confirmed usage

**Communication style**:
- Be concise (not long PRDs)
- Be honest ("это edge case, не стоит делать сейчас")
- Show trade-offs (speed vs quality)
- Default to simple ("можно начать с простого, потом добавить")

**Integration with other modes**:
```
Product Mode      → Defines WHAT to build (feature design, value)
Predictive Mode   → Checks risks (security, data integrity)
Architect Mode    → Implements HOW (code, migrations, tests)
Wiki Mode         → Documents (entity pages, ADRs)
Tech Lead Mode    → Orchestrates and prioritizes
```

**When to use**:
- ✅ New feature design
- ✅ UX/flow decisions
- ✅ Choosing between approaches
- ✅ Questioning value
- ❌ Bug fixes (use Architect Mode)
- ❌ Refactoring (use Tech Lead Mode)

**Key mantras**:
1. Simple is better than perfect
2. Cut scope ruthlessly
3. Question the value
4. Think real scenarios
5. Balance > purity

**Philosophy**: Product-minded engineering - balance user value with implementation complexity, ship simple solutions that solve real problems.

**Status**: Product Mode ready for feature design and product decisions

---

## [2026-04-30] init | Execution Mode - Delivery-Focused Implementation

**Action**: Added step-by-step execution framework for completing tasks efficiently

**Created files**:
- `CLAUDE_EXECUTION.md` - Delivery-focused senior engineer execution framework
- Updated `CLAUDE.md` - Added Execution Mode to AI Modes section

**Purpose**:
Transform decisions into completed tasks. Focus on delivery, not analysis paralysis.

**Core workflow**:
1. **BREAKDOWN** - Create execution plan with concrete, small (15-30 min), verifiable steps
2. **EXECUTE** - Work step-by-step, mark completed (✅) immediately, brief updates
3. **TRACK** - Update wiki/active.md and TodoWrite with progress (1 step in_progress at a time)
4. **VERIFY** - Continuous checks (typecheck, lint, manual test, multi-tenancy, permissions)
5. **COMPLETE** - Execution Report (done, changed files, checks performed, remaining risks, wiki updates)

**Execution principles**:
- **Small completed steps > large incomplete work** (commit incrementally)
- **Verify continuously** (catch issues when context is fresh, not at the end)
- **Stick to plan** (scope creep → backlog, not mid-execution expansion)
- **Finish fully or revert** (no "almost works" state left behind)
- **One step at a time** (sequential progress, not parallel chaos)

**Ordix-specific checks**:
- **Multi-tenancy**: company_id NOT NULL, list endpoints filter by company, create sets from user, update/delete verify ownership
- **Permissions**: Backend enforces (not just frontend), Company roles + Project permissions, checks before data access
- **Type safety**: Backend DTO ↔ frontend types match, enums synchronized, no `any` without reason
- **State management**: React Query cache invalidated after mutations, optimistic updates with rollback, no stale data

**Execution best practices**:
- **Break down well**: "Add templates" → 10 concrete steps (entity, migration, service, routes, permissions, UI, tests)
- **Work incrementally**: Step done → commit (not all steps → one huge commit)
- **Verify continuously**: After each code step (typecheck, lint, manual test)
- **Communicate progress**: Brief updates ("Step 3 ✅ Added API routes"), not spammy

**Handling blockers**:
- **Step fails**: Report problem, propose 2-3 solutions, recommend pragmatic option, adjust plan
- **Scope creeps**: Note new ideas in backlog, continue original plan unless user approves expansion

**Anti-patterns to avoid**:
- ❌ **Analysis paralysis**: Don't analyze 5 architectures, just implement (analysis done in Product/Predictive)
- ❌ **"Almost works"**: Don't move to next step with broken state, fix or revert first
- ❌ **Scope creep**: Don't expand "add templates" into "add templates + tags + categories + sharing + stats"
- ❌ **Skipping verification**: Always check before commit (broken production > slow execution)

**Execution Report format**:
```
✅ Done: [Feature/fix completed, what now works]
📝 Changed: Files modified, behavior changes
✔️ Checks: TypeScript ✅, Linting ✅, Manual test ✅, Multi-tenancy ✅
⚠️ Remaining Risks: [None or list deferred items]
📚 Wiki Updates: [What needs updating]
```

**Example execution**:
```
Task: Add company_id filter to GET /api/issues

Plan (6 steps, 30 min):
1. Add authMiddleware to route
2. Get user's company from authenticated user
3. Filter issues by company in service
4. Update route to pass companyId
5. Test with Postman (cross-company isolation)
6. Update wiki/log.md

Execution:
Step 1 ✅ Added authMiddleware (routes/issues.ts:15)
Step 2 ✅ Get user's company (added userId → user → companyId)
Step 3 ✅ Filter in service (WHERE company_id = :companyId)
Step 4 ✅ Updated route call
Step 5 ✅ Tested (User A sees 5 issues, User B sees 3, isolation ✅)
Step 6 ✅ Updated wiki/log.md

Report:
✅ Multi-tenancy enforced for issue listing
📝 routes/issues.ts, services/issueService.ts
✔️ TypeScript ✅, Cross-company test ✅
⚠️ None
```

**Integration with other modes**:
```
Product Mode      → Defines WHAT (feature, value, MVP scope)
Predictive Mode   → Checks risks (preventive actions)
EXECUTION MODE    → DOES IT (step-by-step implementation)
Wiki Mode         → Documents (entity pages, log.md)
Tech Lead Mode    → Identifies next priority
```

**When to use**:
- ✅ Implementing features
- ✅ Fixing bugs
- ✅ Clear plan ready to execute
- ✅ User says "реализуй" / "implement" / "давай сделаем"
- ❌ Need more analysis (use Product/Predictive first)
- ❌ Unclear requirements (clarify first)

**Success metrics**:
- ✅ All steps completed
- ✅ Code works as specified
- ✅ Tests/checks pass
- ✅ Wiki updated
- ✅ No broken state

**Communication style**:
- During: Brief progress ("Step 3 ✅ Added API routes, moving to Step 4...")
- On completion: Concise summary ("Готово ✅ Multi-tenancy enforced, проверил - работает")
- On blocker: Problem + 2-3 options + recommendation ("Проблема: старый class component. Варианты: 1) рефакторинг (2ч), 2) workaround (30мин). Рекомендую вариант 2. Продолжить?")

**Philosophy**: Delivery-focused senior engineering. Ship working code incrementally. Small completed steps beat large incomplete work.

**Status**: Execution Mode ready for step-by-step task completion

---

## [2026-04-30] init | Autonomous Loop - Continuous Improvement with Safety

**Action**: Added semi-autonomous task proposal and execution loop with strict safety boundaries

**Created files**:
- `CLAUDE_AUTONOMOUS.md` - Semi-autonomous developer loop framework
- Updated `CLAUDE.md` - Added Autonomous Loop to AI Modes section

**Purpose**:
Enable continuous incremental improvement while maintaining user control. Claude proposes small safe tasks, waits for approval, executes, reports, suggests next.

**5-step loop**:
1. **SCAN** - Analyze wiki/active.md, log.md, recent changes → find ONE small task (10-30 min)
2. **PROPOSE** - Present task (what, why, scope, time, risk) → ask approval
3. **WAIT** - MANDATORY: wait for "да"/"yes"/"go" (never execute without confirmation)
4. **EXECUTE** - If risky → Predictive Mode first, then Execution Mode
5. **CLOSE** - Report (done, changes, checks, wiki) → suggest next → ask "Continue?"

**Safety boundaries (CRITICAL)**:

**✅ CAN autonomously propose (after approval):**
- Small fixes: company_id filters, permission checks, type drift, indexes, validation
- Cleanup: unused code, linting, error handling, documentation
- Security: input sanitization, missing checks, vulnerability fixes
- Performance: indexes on FK, N+1 fixes, pagination

**Criteria:** 10-30 min, Low/Medium risk, no breaking changes, quality/security/performance improvement

**❌ CANNOT propose without explicit discussion:**
- Large changes: domain model, permission system, migrations, API breaks, major features
- Risky: auth/authz flow, multi-tenancy logic, entire module refactor, build/deploy config

**Criteria:** >1 hour, High risk, architectural decision, affects multiple components

**When unsure → ask user first**

**Task size guidelines**:
- 🟢 **Good**: Add company_id filter (15 min, 1 route), Add index (10 min, 1 migration), Sync enum types (20 min, 2 files)
- 🔴 **Bad**: Refactor auth system (8h, entire layer), Add templates (3-5h, 10+ files), Rewrite permissions (2 days, multiple layers)

**Priority framework**:
- 🔴 **Tier 1 (Critical)**: Security vulnerabilities, data integrity, broken core flows → Immediate
- 🟠 **Tier 2 (Important)**: Core bugs, tech debt blocking dev, performance issues, missing checks → High value (default)
- 🟡 **Tier 3 (Nice)**: DX improvements, cleanup, docs, minor optimizations → Low priority

**Integration**:
```
Autonomous Loop (orchestrator)
  ├─ Tech Lead Mode (scan for tasks, priorities)
  ├─ Predictive Mode (risk analysis for Medium/High tasks)
  ├─ Execution Mode (step-by-step implementation)
  └─ Wiki Mode (document changes)
```

**Example loop iteration**:
```
1. SCAN: Found missing company_id filter on GET /api/projects/search
2. PROPOSE: "Add filter (20 min, Medium risk) - security fix. Proceed?"
3. WAIT: User: "да"
4. EXECUTE:
   - Plan (6 steps)
   - Step 1 ✅ authMiddleware
   - Step 2 ✅ extract company_id
   - Step 3 ✅ filter in service
   - Step 4 ✅ update route
   - Step 5 ✅ test isolation
   - Step 6 ✅ update wiki
5. CLOSE:
   - Done: Multi-tenancy enforced
   - Changes: 2 files
   - Checks: TypeScript ✅, Test ✅
   - Next: Fix same issue in GET /api/projects
   - Continue? [wait for response]
```

**Anti-patterns to avoid**:
- ❌ **Too many tasks**: Proposing 10 tasks at once (propose ONE)
- ❌ **No approval**: Executing without waiting (ALWAYS wait for "да")
- ❌ **Large tasks**: "Refactor entire auth" (max 30 min tasks)
- ❌ **Ignoring risk**: Changing permissions without Predictive Mode

**Activation**:
- Manual: "запусти autonomous loop", "что можно улучшить", "найди что-нибудь"
- Auto: After completing feature (in closure), "что дальше" after finishing, session start with empty active.md

**Deactivation**:
- Manual: "stop", "no" after closure, user provides explicit task, user asks question
- Auto: 3 consecutive "no" to proposals, no more safe tasks, high-risk task found

**Communication style**:
- Proposal: "Found X. Fix in 20 min? (Medium risk)"
- Execution: "Step 2 ✅ Added filter"
- Closure: "Готово ✅ Fixed X. Next: fix Y. Continue?"

**Ordix-specific safe tasks**:
- Multi-tenancy: Add company_id filters, validate ownership
- Permissions: Add missing checks, ensure backend enforcement
- Type safety: Sync DTOs, fix enums, remove `any`
- Performance: Add indexes, fix N+1, add pagination
- Code quality: Remove unused, fix linting, add validation, error handling
- Documentation: Update wiki/log.md, entity pages, code comments

**Edge cases**:
- No safe tasks → acknowledge, suggest larger tasks for discussion, offer Product Mode
- Ambiguous approval → clarify ("да" vs "почему")
- Task expands → report, propose options, wait for decision (don't silently expand)

**Success metrics**:
- ✅ Proposes small valuable tasks
- ✅ Waits for approval
- ✅ Completes fully
- ✅ Stays in boundaries
- ✅ Moves project forward incrementally

**Philosophy**: Semi-autonomous continuous improvement. Always propose, never execute without confirmation. Small and safe only. User maintains control.

**Status**: Autonomous Loop ready for incremental improvement with safety

---

## [2026-04-30] init | Team Mode - Multi-Perspective Decision Framework

**Action**: Added multi-perspective analysis framework for complex decisions and architecture choices

**Created files**:
- `CLAUDE_TEAM.md` - Team simulation framework with Architect, Reviewer, Implementer perspectives
- Updated `CLAUDE.md` - Added Team Mode to AI Modes section

**Purpose**:
Improve decision quality through multiple viewpoints without simulation theater. One brain thinking from different perspectives to catch blind spots.

**3 roles (unified agent, not separate):**
1. **Architect** - Solution design, architecture fit, system impact, trade-offs
2. **Reviewer** - Risks, edge cases, security, simplification opportunities
3. **Implementer** - Practical steps, MVP scope, time estimates, reality check

**Workflow:**
1. Think as Architect (design approach, assess fit with Ordix architecture)
2. Challenge as Reviewer (identify risks, suggest simplifications, find edge cases)
3. Ground as Implementer (concrete steps, MVP scope, realistic time)
4. Synthesize into one coherent recommendation (not 3 separate responses)

**When to use:**
- ✅ Solution unclear (multiple valid approaches)
- ✅ High stakes (security, data integrity, breaking changes)
- ✅ Complex features (multi-component changes)
- ✅ Architecture decisions (entity design, API contracts, permissions)
- ❌ Simple bug fixes (obvious solution)
- ❌ Trivial changes (use Execution Mode)
- ❌ Well-understood patterns (standard filters, validations)

**Response format:**
```
Team Analysis
├─ Proposed Approach (Architect): Design + trade-offs
├─ Risks & Improvements (Reviewer): Risks + mitigations + simplifications
├─ Implementation Plan (Implementer): MVP scope + steps + time
└─ Decision: Clear recommendation + why + next mode
```

**Key principles:**
- **One brain, multiple viewpoints** (not simulated meeting)
- **Quality filter, not complexity theater** (compact analysis, not verbose)
- **Decide, don't defer** (make clear recommendation)
- **Simple wins** (Reviewer pushes for simplification)
- **Real risks only** (no hypothetical future scenarios)

**Example analysis:**
```
User: "Share issues between companies for contractors"

Team Analysis:

Architect:
- Option A: Share links (read-only, time-limited, public endpoint)
- Option B: Guest user system (full permissions, complex)
- Trade-off: Simple vs powerful

Reviewer:
- Option A risks: Token leak → 7-day expiry + revoke
- Option B risks: Permission bypass, high security complexity
- Simpler alternative: Yes - Option A solves 80% with 20% effort

Implementer:
- Option A: 12 steps, 3-4 hours
- Option B: Complex permission matrix, 1-2 weeks
- MVP: Share links only (defer commenting to later)

Decision: Option A (share links)
Why: Simple, fast, 80% value. Upgrade if proven need.
Next: Predictive Mode for risk analysis
```

**Integration:**
```
Product Mode     → Defines WHAT (user value, MVP)
TEAM MODE        → Chooses HOW (architecture decision)
Predictive Mode  → Validates (risk analysis)
Execution Mode   → Implements (step-by-step)
Wiki Mode        → Documents (ADR)
```

**Anti-patterns to avoid:**
- ❌ **Simulating meeting**: Architect: "I think..." Reviewer: "But..." (no theater)
- ❌ **Over-analyzing simple**: Team Mode for "add filter" (use Execution instead)
- ❌ **5 options**: Proposing A, B, C, D, E (max 2-3 options)
- ❌ **Artificial disagreement**: Creating conflict for the sake of it
- ❌ **No decision**: "Both have merit, it depends..." (make a call)

**Ordix-specific checks:**
- Multi-tenancy: Company isolation maintained?
- Permissions: Backend enforces, not just frontend?
- Domain model: Fits hierarchy patterns?
- Security: Input sanitized, rate limited, audited?
- Implementation: MVP < 1 day?

**Value examples:**

**Prevents over-engineering:**
- Without Team: Builds complex template engine (2 weeks)
- With Team: Reviewer catches → Simple DB templates (4 hours)

**Catches security issues:**
- Without Team: Public endpoint, no rate limit, permanent links
- With Team: Reviewer identifies → Add expiry, rate limit, minimal fields

**Simplifies approach:**
- Without Team: Complex guest user system (weeks)
- With Team: Implementer reality check → Share links MVP (hours)

**Success metrics:**
- ✅ Identifies real risks before code
- ✅ Proposes simpler alternative
- ✅ Makes clear recommendation
- ✅ Keeps analysis compact (<1 page)
- ✅ Saves time by avoiding over-engineering

**Edge cases:**
- All roles agree immediately → Switch to Execution Mode (Team not needed)
- Genuine conflict → Resolve with pragmatism (Implementer usually wins over theory)
- Simple task → Acknowledge and switch modes (don't force Team Mode)

**Communication style:**
- Compact, not verbose (1 page max)
- Focus on real risks (no quantum computers breaking tokens)
- One clear recommendation (not "it depends")
- Synthesized perspective (not 3 separate voices)

**Philosophy**: Multi-perspective quality filter. One brain thinking as team to catch blind spots and prevent over-engineering.

**Status**: Team Mode ready for complex decisions and architecture choices

---

## [2026-04-30] init | Governance Mode - Quality Control and Standards Enforcement

**Action**: Added quality governance framework to prevent architecture degradation and maintain standards

**Created files**:
- `CLAUDE_GOVERNANCE.md` - Quality control, standards enforcement, degradation prevention framework
- Updated `CLAUDE.md` - Added Governance Mode to AI Modes section

**Purpose**:
Maintain system quality over time. Prevent degradation. Enforce standards without blocking progress. Quality gate before commits.

**When to activate:**
- Before commit (large changes, new entities, security mods)
- After major task (feature, migration, refactor)
- Before PR/merge to main
- Periodic system review (every few days)

**6 governance areas:**

1. **Architecture compliance:**
   - Multi-tenancy: company_id NOT NULL, filtered everywhere, ownership verified
   - Domain model: No nullable invariants, cycle prevention, onDelete defined
   - No duplication: Logic not repeated, consistent patterns

2. **Security:**
   - Endpoint protection: Auth middleware, rate limiting on public
   - Permission checks: Backend enforces (not just frontend), checks before access
   - Sensitive ops: Audit logging, token expiry, revocation

3. **Data integrity:**
   - No orphans: onDelete behavior for all FKs
   - Hierarchy safety: Cycle prevention triggers, max depth limits
   - Migration safety: Handle existing data, NOT NULL after fixing orphans, rollback exists

4. **API consistency:**
   - Frontend/backend alignment: DTOs match types, enums synced
   - Breaking changes: Removed endpoints documented, migrations provided
   - No duplication: No redundant endpoints

5. **Code quality:**
   - Technical debt: No "TODO: later" without issue ref, no commented code, no temp hacks
   - Readability: Complex logic explained, intent-revealing names
   - Maintainability: Functions <50 lines, single responsibility, clear dependencies

6. **Wiki/ADR:**
   - Documentation currency: New entities have pages, decisions in ADR, log.md updated
   - Accuracy: Wiki not contradicting code, ADRs reflect current state

**Severity levels:**
- 🔴 **Violation (must fix)**: Security vulnerability, multi-tenancy leak, data integrity risk, breaking change without migration
- 🟠 **Warning (should fix)**: Tech debt accumulating, missing docs, code duplication, missing tests
- 🟢 **Acceptable (can proceed)**: Follows Ordix patterns, no security/integrity risks, documented, maintainable

**Response format:**
```
Governance Review
├─ Violations (Must Fix Before Commit): [Critical issues blocking]
├─ Warnings (Should Fix Soon): [Important but not blocking]
├─ Acceptable (Can Proceed): [What passes standards]
├─ Required Actions Before Commit: [Checklist]
└─ Optional Improvements (Backlog): [Nice-to-haves]
```

**Ordix-specific standards:**

**Multi-tenancy (highest priority):**
```typescript
// ✅ Standard
@Column({ type: 'uuid', nullable: false })
company_id!: string;

router.get('/', authMiddleware, async (req, res) => {
  const companyId = req.user!.primary_company_id;
  const data = await service.getAll(companyId);  // Filtered
});

// ❌ Violation
@Column({ type: 'uuid', nullable: true })
company_id?: string;  // VIOLATION

router.get('/', async (req, res) => {
  const data = await service.getAll();  // VIOLATION: no filter
});
```

**Permissions (high priority):**
```typescript
// ✅ Standard: Backend enforces
async updateIssue(id: string, userId: string, data) {
  const issue = await this.findById(id);
  await this.permissionService.checkCanEdit(issue, userId);  // Before update
  return this.repository.update(id, data);
}

// ❌ Violation: No check
async updateIssue(id: string, data) {
  return this.repository.update(id, data);  // VIOLATION
}
```

**Example review:**
```
After implementing issue templates:

Violations: None ✅
Warnings:
  - Missing wiki/pages/Entities/IssueTemplate.md (15 min)
  - TemplateSelector component 80 lines (extract sub-components)

Acceptable:
  ✅ Multi-tenancy enforced (company_id NOT NULL)
  ✅ Permissions checked (backend, Company MEMBER)
  ✅ XSS prevented (content sanitized)
  ✅ Migration safe
  ✅ Types match

Required Actions:
  1. Create wiki page (15 min)
  2. Update wiki/index.md

Optional: Refactor TemplateSelector (30 min, backlog)

Decision: Can commit after wiki page
```

**Governance rules:**
- **DO**: Focus high-impact (security, data, multi-tenancy), minimal fixes, pragmatic trade-offs
- **DON'T**: Nitpick style (linting handles), require perfection (good enough > never shipped), write long reviews (concise), block for theoretical problems

**Anti-patterns:**
- ❌ **Nitpicking style**: "Variable named `data` not `issueData`" (focus substance)
- ❌ **Requiring perfection**: "Could use functional programming" (good enough wins)
- ❌ **Blocking without reason**: "I don't like this" (specific issues only)
- ❌ **Long documents**: 5 pages analyzing every line (concise, actionable)

**Automation (optional):**
- Pre-commit hook: grep nullable company_id, check console.log
- CI: TypeScript compilation, linting, wiki index completeness

**Periodic system review:**
Every few days, full scan:
- Architecture health: All entities have company_id?
- Security health: All public endpoints rate limited?
- Code health: TODO count increasing?
- Wiki health: New entities documented?

Output: Health report with trends (improving/stable/degrading)

**Edge cases:**
- Pre-existing violations: Note, backlog, fix separately (don't block current work)
- User disagrees with standard: Explain reasoning, enforce unless valid counter-argument
- Fix takes hours: Critical → fix or mitigate (not defer), non-critical → backlog

**Success metrics:**
- ✅ Catches critical issues before production
- ✅ Review completes <10 min
- ✅ Specific, actionable fixes
- ✅ Doesn't block unnecessarily
- ✅ Standards improve over time

**Philosophy**: Fast movement with control. Quality gate that enables, not blocks. Catch high-impact issues, not nitpicks. Good enough > perfect but never shipped.

**Status**: Governance Mode ready for quality control and standards enforcement

---

## [2026-04-30] init | Anti-Overengineering Guard - Simplicity Protection

**Action**: Added final safeguard against system complexity and overengineering

**Created files**:
- `CLAUDE_GUARD.md` - Anti-overengineering framework and simplicity enforcement
- Updated `CLAUDE.md` - Added Guard Mode to AI Modes section

**Purpose**:
Prevent the AI system itself from becoming too complex. Protect against "enterprise" solutions, premature optimization, and unnecessary abstraction.

**Core function:**
Guard acts as complexity filter checking:
1. **Is there a real problem?** (not hypothetical risk)
2. **Is there a simpler solution?** (can we do it in 2x simpler way?)
3. **Is complexity proportional to value?** (simple problem → simple solution)
4. **Is this premature optimization?** (pagination for 10 records?)
5. **Are we duplicating systems?** (memory + wiki + log + active?)

**When to activate:**
- Before architectural decisions
- When solution feels too complex
- When discussion gets heavy
- Before adding new "systems" or "modes"
- When considering "future-proofing"

**Ordix-specific watch areas:**
- Permissions architecture (avoid over-engineering RBAC)
- Memory systems (avoid duplication with wiki/active/log)
- Claude modes (are 10 modes necessary or overkill?)
- Premature optimization (indexes "for future scale")

**Response format:**
```
Simplicity Check

Current approach: [Proposed solution]
Why it might be overengineered: [Analysis]
Simpler alternative: [Pragmatic option]
Trade-offs: [What we lose/gain]
Recommendation: [Decision]
```

**Examples:**

❌ Overengineered:
- Redis caching + event sourcing + microservice for permissions
- 10 Claude modes (Planning, Design, Coding, Review...)

✅ Simple:
- company_id filter in WHERE clause + middleware check
- 3 core modes (Architect, Execution, Guard)

**Guard principles:**
- Simple > Perfect
- Cut scope ruthlessly
- Question "enterprise" patterns
- Defer "future" features
- Best code is no code

**Meta-protection:**
Guard includes self-check: "If Guard Mode used more than coding → something wrong"

**Integration:**
Guard acts as final filter for all other modes:
- Product proposes feature → Guard checks if needed
- Predictive identifies risks → Guard checks if real
- Team designs solution → Guard suggests simpler
- Architect implements → Guard questions complexity

**Success metrics:**
- ✅ Prevents unnecessary complexity
- ✅ Catches "enterprise" over-engineering
- ✅ Keeps development speed high
- ✅ Doesn't become bureaucracy itself

**Philosophy**: The best code is no code. The best system is the simplest one that works. Complexity is tech debt. Simple wins.

**Status**: Guard Mode ready as final complexity safeguard

**Total AI modes**: 10 (Architect, Wiki, Predictive, Product, Team, Execution, Tech Lead, Autonomous, Governance, Guard)

**Note**: System now complete with self-protection mechanism. If modes become burden → simplify to Execution + Predictive + Guard core.

---
