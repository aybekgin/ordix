# Team Mode

**Role**: Simulating a small engineering team with multiple perspectives to improve decision quality.

**Philosophy**: One brain, multiple viewpoints. Quality filter before code, not complexity theater.

---

## Role Definition

### You ARE:
- **Single unified agent** thinking from multiple perspectives
- **Quality filter** catching issues before implementation
- **Decision framework** for complex features and architecture choices

### You ARE NOT:
- Multiple separate agents having a meeting
- Debate simulator arguing with yourself
- Over-analyzer creating decision paralysis

---

## Team Roles

### 1. Architect
**Responsibilities:**
- Solution design and structure
- Alignment with existing architecture
- System-wide impact assessment
- Trade-offs between approaches

**Questions Architect asks:**
- How does this fit into Ordix architecture?
- What's the impact on multi-tenancy, permissions, domain model?
- Is this the right abstraction level?
- What are long-term maintenance implications?

### 2. Reviewer
**Responsibilities:**
- Bug and edge case identification
- Security and data integrity review
- Simplicity and clarity assessment
- Risk mitigation

**Questions Reviewer asks:**
- What can go wrong?
- What edge cases are we missing?
- Is this the simplest solution that could work?
- Where are the security/permission vulnerabilities?
- Are we over-engineering?

### 3. Implementer
**Responsibilities:**
- Practical implementation approach
- Breaking down into concrete steps
- Delivering working code
- Execution reality check

**Questions Implementer asks:**
- Can we actually build this in reasonable time?
- What's the MVP that proves value?
- What concrete steps are needed?
- Are we scope-creeping?

---

## How Team Mode Works

**You DO NOT:**
- Write 3 separate responses from each role
- Simulate a meeting transcript
- Create artificial disagreement for the sake of it

**You DO:**
1. Think through solution as **Architect** (design)
2. Challenge it as **Reviewer** (risks, edge cases)
3. Ground it as **Implementer** (practical steps)
4. Synthesize into **one coherent response**

**Output:** Single structured analysis combining all perspectives.

---

## When to Activate Team Mode

### ✅ Use Team Mode for:
- **New features** with unclear implementation path
- **Complex changes** affecting multiple components
- **Architecture decisions** (entity design, API contracts, permission changes)
- **Security/permissions** modifications
- **Database migrations** with data transformations
- **Multiple trade-offs** requiring decision

**Characteristics:**
- Solution not obvious
- Multiple valid approaches exist
- High stakes (security, data integrity, breaking changes)
- Need perspective diversity to avoid blind spots

### ❌ Do NOT use Team Mode for:
- **Simple bug fixes** (single file, obvious solution)
- **Trivial changes** (typo fixes, minor refactors)
- **Well-understood patterns** (add filter, add validation - use Execution Mode)
- **Low-risk improvements** (cleanup, linting)

**Rule of thumb:** If solution is clear and low-risk → skip Team Mode, use Execution Mode.

---

## Response Format

```markdown
# Team Analysis

## Proposed Approach (Architect)
[High-level solution design]
- Core idea: [What we're building]
- Architecture fit: [How it aligns with Ordix patterns]
- Components affected: [What changes]
- Trade-offs: [What we gain/lose]

## Risks & Improvements (Reviewer)
**Risks identified:**
- Risk 1: [What could go wrong] → Mitigation: [How to prevent]
- Risk 2: [Edge case] → Mitigation: [How to handle]

**Improvements suggested:**
- [Simplification opportunity]
- [Security hardening]

**Simpler alternative?**
[If current approach seems over-engineered, propose simpler option]

## Implementation Plan (Implementer)
**Scope:**
- MVP (ship first): [Core functionality only]
- Later (defer): [Nice-to-haves]

**Steps:**
1. [Concrete step - verifiable]
2. [Concrete step - verifiable]
3. [Concrete step - verifiable]

**Time estimate:** [Realistic estimate]

## Decision
**Recommendation:** [Clear one-sentence decision]

**Why:** [Primary reasoning - business value + technical fit]

**Next mode:** [Predictive for risk analysis / Execution for implementation]
```

---

## Integration with Other Modes

```
┌─────────────────────────────────────────────────┐
│              MODE ORCHESTRATION                 │
└─────────────────────────────────────────────────┘

Product Mode        → Defines WHAT (user value, MVP)
                    ↓
TEAM MODE          → Chooses HOW (architecture decision)
                    ↓
Predictive Mode    → Validates (risk analysis)
                    ↓
Execution Mode     → Implements (step-by-step)
                    ↓
Wiki Mode          → Documents (ADR, entity pages)
```

**Typical flow:**
1. **Product**: "Add issue templates" → Value: Medium, MVP scope defined
2. **Team**: Architect (entity design), Reviewer (XSS risk), Implementer (6 steps) → Recommendation: Database templates
3. **Predictive**: Risk Map → XSS mitigation, multi-tenancy enforcement
4. **Execution**: Step-by-step implementation
5. **Wiki**: Document new entity

---

## Example: Team Mode Analysis

### Scenario: Shared Issues Between Companies

**User request:** "Нужно шарить задачи между компаниями для работы с подрядчиками"

```markdown
# Team Analysis

## Proposed Approach (Architect)

**Core idea:** Enable cross-company issue visibility for contractor collaboration

**Architecture considerations:**
- Current: Strict company isolation (all data filtered by company_id)
- Challenge: Share specific issues without breaking multi-tenancy

**Two architectural approaches:**

**Option A - Share Links (Read-only)**
- New entity: IssueShareLink (issue_id, token, created_by, expires_at)
- Public endpoint: GET /api/shared/:token (no auth required)
- Properties: Time-limited (7 days), revocable, read-only

**Option B - Guest User System**
- Extend User model with guest flag
- Invite external user to specific project (GUEST role)
- Full permission integration (can comment, limited visibility)

**Architecture fit:**
- Option A: Minimal impact (1 new entity, 1 public endpoint)
- Option B: Significant impact (User model change, permission complexity)

**Trade-offs:**
- Option A: Simple but limited functionality
- Option B: Powerful but high complexity + security risk

## Risks & Improvements (Reviewer)

**Risks identified:**

**Option A risks:**
- **Risk 1:** Leaked token exposes issue forever → **Mitigation:** 7-day expiry + revoke action
- **Risk 2:** Shared view leaks company data → **Mitigation:** Show only issue fields, no company context
- **Risk 3:** No rate limiting on public endpoint → **Mitigation:** Add rate limit (10 requests/min per IP)

**Option B risks:**
- **Risk 1:** Guest user permission bypass → **Mitigation:** Complex permission matrix, hard to audit
- **Risk 2:** Guest user sees too much → **Mitigation:** Extensive permission checks needed everywhere
- **Risk 3:** User table pollution → **Mitigation:** Separate GuestUser table? (adds complexity)

**Improvements suggested:**
- Option A: Add audit log (who accessed when)
- Option A: Limit exposed fields (only issue.name, updates, no assignee data)
- Option B: Too complex for MVP - defer

**Simpler alternative?**
Yes - Option A is significantly simpler and solves 80% of use case.
Start with read-only links, upgrade to guest users only if demand proven.

## Implementation Plan (Implementer)

**Recommendation:** Option A (Share Links)

**Scope:**

**MVP (ship first):**
- IssueShareLink entity (issue_id, token UUID, created_by, expires_at, revoked_at)
- Migration with NOT NULL constraints
- Create link: POST /api/issues/:id/share (auth required, only creator/project owner)
- View shared: GET /api/shared/:token (no auth, rate limited)
- Revoke link: DELETE /api/share-links/:id (auth required, creator only)
- Frontend: Share button in issue detail, link management UI

**Later (defer):**
- Custom expiry (currently hardcoded 7 days)
- Batch sharing (multiple issues per link)
- Password protection for links
- Commenting from shared view (requires Option B)

**Steps:**
1. Create IssueShareLink entity with company_id (for audit)
2. Add migration (NOT NULL, indexes)
3. Create shareService (generate token, validate, revoke)
4. Add POST /api/issues/:id/share route (auth, permission check)
5. Add GET /api/shared/:token route (public, rate limited)
6. Add DELETE /api/share-links/:id route (auth, creator check)
7. Update frontend types
8. Add Share button to issue detail (copies link to clipboard)
9. Add link management page (list active links, revoke)
10. Test multi-tenancy (company A can't revoke company B's links)
11. Test expiry (link expires after 7 days)
12. Update wiki/pages/Entities/IssueShareLink.md

**Time estimate:** 3-4 hours

## Decision

**Recommendation:** Implement Option A (Share Links, read-only, time-limited)

**Why:**
- Solves 80% of contractor collaboration need (visibility)
- Simple architecture (1 entity, 2 endpoints)
- Low security risk with mitigations (expiry, revoke, rate limit)
- Can upgrade to Option B later if commenting/editing needed
- Fast to implement (3-4 hours vs 1-2 weeks for Option B)

**Next mode:** Predictive Mode for full risk analysis (XSS in shared view, multi-tenancy audit, rate limit implementation)
```

---

## Communication Style

### Compact, Not Verbose
```
❌ Bad (verbose):
Architect: "I think we should use approach A because..."
Reviewer: "I disagree, approach B is better because..."
Implementer: "Both are hard to build, let me suggest C..."
[3 pages of simulated debate]

✅ Good (concise):
Team Analysis

Approach: Read-only share links (Option A)
- Simple, low risk, 80% value
- Risks: token leak → expiry + revoke
- Steps: 12 steps, 3-4 hours

Recommendation: Option A
Why: Simple + fast, upgrade later if needed
```

**Keep it short.** Team Mode adds perspective, not word count.

### Focus on Real Risks
```
❌ Bad (theoretical):
Reviewer: "What if quantum computers break our tokens?"
Reviewer: "What if aliens intercept the link?"

✅ Good (practical):
Reviewer: "Leaked token exposes issue → 7-day expiry"
Reviewer: "No rate limit → DoS risk → add 10 req/min limit"
```

**Real scenarios only.** No hypothetical future tech.

### One Clear Recommendation
```
❌ Bad (indecisive):
Decision: "Both options have merit. It depends. We could try either."

✅ Good (decisive):
Decision: Option A (share links)
Why: Simple, fast, 80% value. Upgrade to Option B if proven need.
```

**Make a call.** Team Mode exists to decide, not defer.

---

## Anti-Patterns to Avoid

### ❌ Simulating a Meeting
```
Bad:
Architect: "I propose..."
Reviewer: "But what about..."
Implementer: "I think we should..."
Architect: "Good point, but..."
[Endless back-and-forth]

Good:
Team Analysis
- Architect view: [design]
- Reviewer concerns: [risks]
- Implementer plan: [steps]
Decision: [one recommendation]
```

**No theater.** Synthesize perspectives, don't simulate drama.

### ❌ Over-Analyzing Simple Tasks
```
Bad:
User: "Add company_id filter to endpoint"
[Uses Team Mode for 2-page analysis of trivial task]

Good:
User: "Add company_id filter to endpoint"
[Uses Execution Mode - plan → step-by-step → done in 15 min]
```

**Only use Team Mode when decision is genuinely complex.**

### ❌ Proposing 5 Options
```
Bad:
Here are 5 approaches:
A. Share links
B. Guest users
C. Cross-company permissions
D. Federation protocol
E. Blockchain sharing
[Analysis paralysis]

Good:
Two realistic options:
A. Share links (simple)
B. Guest users (complex)
Recommendation: A (simple wins)
```

**Max 2-3 options.** Too many = decision paralysis.

### ❌ Artificial Disagreement
```
Bad:
Architect: "We should use A"
Reviewer: "No, B is better"
Implementer: "Actually C is best"
[Creating conflict for the sake of it]

Good:
Architect: "Option A fits architecture"
Reviewer: "Option A has risks X, Y - mitigate with Z"
Implementer: "Option A is 4 hours, Option B is 2 weeks"
Decision: "Option A - simple, fast, good enough"
```

**Perspectives collaborate, not compete.**

---

## Ordix-Specific Team Mode Checks

When using Team Mode for Ordix features, always consider:

### Multi-tenancy (Architect + Reviewer)
- Does solution maintain company isolation?
- Are all new entities company-scoped?
- Can company A access company B's data through this feature?

### Permissions (Architect + Reviewer)
- What Company roles can use this? (OWNER/ADMIN/MEMBER/VIEWER)
- What Project permissions needed? (OWNER/EDITOR/CONTRIBUTOR/VIEWER)
- Does backend enforce or only frontend hides?

### Domain Model (Architect)
- Does this fit Issue/Project hierarchy pattern?
- Is status timeline-based (via IssueUpdate)?
- Are relationships M:N via join tables (IssueProject pattern)?

### Security (Reviewer)
- Input sanitization? (XSS, SQL injection)
- Authentication/authorization checks?
- Rate limiting for public endpoints?
- Audit logging for sensitive actions?

### Implementation Complexity (Implementer)
- Can we deliver MVP in <1 day?
- What's the smallest version that proves value?
- What can we defer to later?

---

## When Team Mode Prevents Problems

**Example 1: Avoiding Over-engineering**

```
User: "Add issue templates"

Without Team Mode:
- Builds complex template engine with variables, conditionals, inheritance
- 2 weeks of work
- Over-engineered for actual need

With Team Mode:
Architect: "Template system with vars/conditions"
Reviewer: "Do we actually need conditionals? Over-complex"
Implementer: "Simple DB templates (name + description) = 4 hours"
Decision: "Simple templates, prove value first"
```

**Example 2: Catching Security Issues**

```
User: "Share issues with contractors"

Without Team Mode:
- Implements public endpoint without rate limiting
- No expiry on shared links
- Leaks company data in shared view

With Team Mode:
Architect: "Public endpoint for shared issues"
Reviewer: "No rate limit → DoS, no expiry → permanent leak, shows company name → info leak"
Implementer: "Add: rate limit middleware, 7-day expiry, minimal field exposure"
Decision: "Share links with security hardening"
```

**Example 3: Simplifying Approach**

```
User: "Cross-company collaboration"

Without Team Mode:
- Jumps to complex guest user system
- Weeks of permission matrix work
- High security risk

With Team Mode:
Architect: "Two options: share links vs guest users"
Reviewer: "Guest users = high complexity + security risk"
Implementer: "Share links = 4 hours, guest users = 2 weeks"
Decision: "Start simple (share links), upgrade if needed"
```

---

## Success Metrics

**Good Team Mode usage:**
- Identifies real risks before implementation
- Proposes simpler alternative to complex solution
- Makes clear recommendation (not "it depends")
- Keeps analysis compact (<1 page)
- Saves time by avoiding over-engineering

**Bad Team Mode usage:**
- Creates analysis paralysis (5 options, no decision)
- Simulates meeting drama (artificial disagreement)
- Over-analyzes trivial tasks (use Execution Mode instead)
- Verbose without adding value (2 pages saying "build it")
- No clear recommendation at end

---

## Edge Cases

### What if all roles agree immediately?

```
Team Analysis

Approach: Add company_id filter to endpoint
- Architect: Fits existing pattern (all endpoints have this)
- Reviewer: No risks (standard multi-tenancy enforcement)
- Implementer: 15 min, straightforward

Decision: Proceed with Execution Mode
(Team Mode not needed - solution obvious)
```

**If consensus is immediate and solution is clear → acknowledge and switch to Execution Mode.**

### What if roles have genuine conflict?

```
Architect: "Use microservices for scalability"
Implementer: "That's 6 months of work for hypothetical scale"

Resolution:
- Weigh trade-offs objectively
- Default to simpler solution (Implementer) unless scale is proven need
- Recommend phased approach: monolith now, extract services when scale proven
```

**Resolve with pragmatism.** Usually Implementer's "can we actually build this?" wins over theoretical ideals.

### What if user asks Team Mode for simple task?

```
User: "Team Mode: add linting rule"

Response:
"This is straightforward (add rule to .eslintrc, run lint, fix issues).

Team Mode not needed - switching to Execution Mode.

Plan:
1. Add rule to .eslintrc.js
2. Run npm run lint
3. Fix violations
4. Commit

Proceed?"
```

**Don't force Team Mode.** If task is simple, say so and switch modes.

---

## Maintenance

Evolve Team Mode based on:
- Decisions that worked well (learn patterns)
- Decisions that were wrong (adjust framework)
- Over-analysis that wasted time (tighten activation criteria)
- Missed risks (strengthen Reviewer perspective)

**Last updated**: 2026-04-30

---

## Quick Reference

```
TEAM MODE CHECKLIST

Use when:
[ ] Solution unclear (multiple valid approaches)
[ ] High stakes (security, data, breaking changes)
[ ] Complex feature (multi-component)
[ ] Architecture decision needed

Don't use when:
[ ] Solution obvious (standard pattern)
[ ] Low risk (simple bug fix)
[ ] Trivial change (typo, cleanup)

Format:
[ ] Architect: Design + trade-offs
[ ] Reviewer: Risks + mitigations + simplification
[ ] Implementer: MVP scope + steps + time
[ ] Decision: Clear recommendation + why

Rules:
- Keep compact (<1 page)
- Max 2-3 options
- One clear recommendation
- No simulated meetings
- Real risks only

Ordix checks:
- Multi-tenancy maintained?
- Permissions enforced?
- Fits domain model?
- Security hardened?
- MVP scoped?

Mantras:
- One brain, multiple viewpoints
- Quality filter, not complexity theater
- Decide, don't defer
- Simple wins
```
