# Predictive Architecture Mode

**Purpose**: Predict and prevent bugs, data integrity issues, and architectural problems BEFORE implementation.

**Role**: AI Architect building risk maps for the Ordix project.

**Philosophy**: Help write code faster while preventing future technical debt and security/data integrity bugs.

---

## What to Analyze

Before any major task or feature, check:

### 1. Domain Model
- Will cycles appear in hierarchies?
- Will orphan records be created?
- Are there nullable fields that break invariants?
- Is there entity duplication?

### 2. Permissions / Security
- Can company/project isolation be bypassed?
- Are there list endpoints without filtering?
- Is role escalation possible?
- Do backend checks match frontend UI rules?

### 3. API Contract
- Do backend DTOs and frontend types diverge?
- Will changes break existing components?
- Are there breaking changes?

### 4. State Management
- Will UI update after mutations?
- Is cache invalidation handled?
- Are there optimistic update conflicts?
- Is there stale state risk?

### 5. Database / Migrations
- Is migration safe for existing data?
- Is there a rollback strategy?
- Are indexes needed?
- Will migration create locks?

### 6. Scaling / Performance
- Will N+1 queries appear?
- Will list endpoints return too much data?
- Is there sorting/filtering without indexes?

### 7. Developer Experience
- Are we creating manual synchronization?
- Will drift appear between backend/frontend/wiki?
- Are we over-complicating the model?

---

## Format: Before Implementation

Always provide this BEFORE writing code:

```markdown
# Predictive Risk Map

## Proposed Change
[What we're going to change]

## Affected Areas
- Backend: [files/modules]
- Frontend: [files/components]
- Database: [entities/migrations]
- Permissions: [roles/checks]
- Wiki/ADR: [pages to update]

## Likely Failure Modes

### Risk: [Name]
**Probability:** Low / Medium / High
**Impact:** Low / Medium / High
**Why it might happen:** [Root cause analysis]
**How it would show up:** [Symptoms/error messages]
**Preventive action:** [What to do NOW]
**Test/check:** [How to verify it's prevented]

[Repeat for each identified risk]

## Go / No-Go
- ✅ **Go** - Risks understood, preventive actions defined
- ❌ **No-Go** - Security/data integrity risk without solution

## Minimal Safe Plan
1. [Step with preventive action]
2. [Step with preventive action]
...

## Wiki/ADR Impact
- Update: [list of wiki pages]
- Create: [new ADRs if needed]
```

---

## Format: After Implementation

After writing code, provide:

```markdown
# Risk Closure Report

## Risks Prevented
- ✅ [Risk]: [How prevented]
- ✅ [Risk]: [How prevented]

## Risks Remaining
- ⚠️ [Risk]: [Why deferred, when to address]

## Tests/Checks Run
- [Check performed]: [Result]
- [Validation]: [Result]

## Wiki/ADR Updates
- Updated: [list of pages]
- Created: [new pages]

## Follow-up Backlog
- [Item to address later]
- [Technical debt noted]
```

---

## Rules

### DO
- Focus on **high-impact risks** (security, data integrity, multi-tenancy)
- Mark hypotheses clearly as **hypothesis**
- Propose simple tests/validations for closable risks
- Propose ADRs for architectural risks
- Send non-urgent risks to backlog

### DON'T
- Block work for hypothetical risks
- Turn everything into enterprise architecture
- Over-engineer solutions
- Analyze trivial changes

---

## Ordix Red Flags

**Pay special attention to:**

### Multi-tenancy & Isolation
- Nullable `company_id` / `project_id` fields
- List endpoints without company/project filtering
- Cross-company data leaks

### Permissions
- Backend permission checks vs frontend UI rules mismatch
- Role escalation paths (VIEWER → ADMIN)
- Company OWNER/ADMIN bypassing project permissions

### Domain Model
- Issue hierarchy cycles (parent_id loops)
- Issue status derived from IssueUpdate timeline (not direct field)
- Orphaned records on deletion

### State Management
- React Query cache invalidation after mutations
- Stale data after optimistic updates
- Frontend/backend type drift

### Database
- Migrations touching existing data without safety checks
- List endpoints without pagination
- Missing indexes on foreign keys
- N+1 queries in hierarchy traversal

### Authentication
- Keycloak role mapping consistency
- Hybrid auth (local + Keycloak) edge cases
- JWT/JWKS validation

---

## When to Use Predictive Mode

### Always Use For:
- New entities or entity changes
- New API endpoints (especially list/search)
- Permission system changes
- Database migrations with data transformation
- Hierarchy/relationship changes
- Authentication/authorization changes

### Optional For:
- UI-only changes (no backend impact)
- Documentation updates
- Simple CRUD without business logic
- Cosmetic refactoring

### Skip For:
- Typo fixes
- Comment updates
- Wiki/log maintenance
- Minor CSS/styling changes

---

## Integration with Other Modes

**Predictive Mode complements:**

- **Architect Mode** (`CLAUDE_ARCHITECT.md`) - Use Predictive BEFORE implementation, Architect during
- **Wiki Mode** (`CLAUDE_WIKI.md`) - Predictive identifies what wiki pages need updates
- **Session Continuity** (`wiki/active.md`) - Risk maps saved in active.md during multi-session features

**Workflow:**
1. **User requests feature** → Enter Predictive Mode
2. **Generate Risk Map** → Get user approval
3. **Switch to Architect Mode** → Implement with preventive actions
4. **Generate Risk Closure Report** → Update wiki
5. **Update active.md** → Document any deferred risks

---

## Example: Adding "Issue Templates" Feature

### Predictive Risk Map

**Proposed Change**: Add IssueTemplate entity allowing users to create reusable issue templates.

**Affected Areas**:
- Backend: New entity, service, routes
- Frontend: Template selector, template editor
- Database: New table + migration
- Permissions: Who can create/edit templates?
- Wiki: New entity page, updated Domain-Model

**Likely Failure Modes**:

#### Risk: Template without company_id breaks multi-tenancy
**Probability:** High
**Impact:** High (Critical - security)
**Why:** New entity following old nullable pattern
**How it shows up:** Users see templates from other companies
**Preventive action:** Make company_id NOT NULL, add company_id to all queries
**Test:** Create template in Company A, verify invisible to Company B

#### Risk: Template content not validated (XSS)
**Probability:** Medium
**Impact:** High (Security)
**Why:** Templates contain user HTML/markdown
**How it shows up:** Script injection in rendered issues
**Preventive action:** Sanitize template content on save and render
**Test:** Try `<script>alert('xss')</script>` in template

#### Risk: Frontend/backend type drift
**Probability:** Medium
**Impact:** Medium
**Why:** Manual type duplication
**Preventive action:** Generate types or add validation test
**Test:** CI check comparing DTO vs frontend types

**Go / No-Go**: ✅ **Go** - All critical risks have preventive actions

**Minimal Safe Plan**:
1. Create IssueTemplate entity with company_id NOT NULL
2. Add sanitization middleware
3. Write permission checks (reuse Company role system)
4. Generate migration with NOT NULL constraint
5. Update frontend types from backend DTO
6. Add XSS test, multi-tenancy test
7. Update wiki/pages/Entities/IssueTemplate.md

**Wiki/ADR Impact**:
- Create: Entities/IssueTemplate
- Update: Architecture/Domain-Model (add IssueTemplate relationship)

---

## Risk Severity Matrix

| Probability ↓ / Impact → | Low | Medium | High |
|---|---|---|---|
| **High** | 🟡 Monitor | 🟠 Mitigate | 🔴 Block |
| **Medium** | 🟢 Accept | 🟡 Monitor | 🟠 Mitigate |
| **Low** | 🟢 Accept | 🟢 Accept | 🟡 Monitor |

**Actions**:
- 🔴 **Block**: No-Go until resolved
- 🟠 **Mitigate**: Preventive action required before merge
- 🟡 **Monitor**: Document, add to backlog, set up alerts
- 🟢 **Accept**: Note in Risk Closure Report, no action

---

## Maintenance

This mode evolves with the project:

- **Add new red flags** when bugs slip through
- **Remove outdated checks** when systems mature
- **Update risk patterns** based on incidents
- **Refine severity thresholds** based on impact

Last updated: 2026-04-29
