# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Workspace Overview

Ordix is a full-stack application built with Node.js + Express (backend) and React + Vite (frontend), using PostgreSQL as the database. The project uses a monorepo structure with npm workspaces for managing both frontend and backend packages.

Key technologies:
- **Backend**: Node.js, Express, TypeScript, TypeORM, PostgreSQL
- **Frontend**: React 19, TypeScript, Vite, Zustand (state), React Query (server state), Ant Design (UI), React Router
- **Database**: PostgreSQL with TypeORM migrations
- **Development**: npm workspaces, nodemon, ts-node, concurrently

## Project Structure

```
ordix/
├── backend/                    # Express API server (port 3001)
│   ├── src/
│   │   ├── entities/          # TypeORM entity models (User, Project, Issue, etc.)
│   │   ├── migrations/        # TypeORM migration files
│   │   ├── routes/            # Express route handlers
│   │   ├── services/          # Business logic layer
│   │   ├── dtos/              # Data transfer objects for request/response
│   │   ├── middleware/        # Express middleware (error handling, etc.)
│   │   ├── config/            # Configuration files (database connection)
│   │   ├── utils/             # Utility functions
│   │   ├── types/             # TypeScript type definitions
│   │   ├── index.ts           # Application entry point
│   │   └── ormconfig.ts       # TypeORM configuration
│   └── package.json
├── frontend/                   # React Vite application (port 5173)
│   ├── src/
│   │   ├── components/        # Reusable React components
│   │   ├── pages/             # Page/route components (LoginPage, RegisterPage, etc.)
│   │   ├── hooks/             # Custom React hooks (useUsers, useAuth, etc.)
│   │   ├── stores/            # Zustand store instances (authStore, userStore)
│   │   ├── services/          # API client services
│   │   ├── types/             # TypeScript type definitions
│   │   ├── utils/             # Utility functions (commandParser, etc.)
│   │   └── App.tsx            # Main app component with routing
│   └── package.json
├── docker-compose.yml         # PostgreSQL service definition
└── package.json              # Root workspace configuration
```

## Common Development Commands

### Root Commands (run from project root)
```bash
npm run dev              # Start both backend and frontend simultaneously (concurrently)
npm run build            # Build both backend (tsc) and frontend (vite build)
npm run lint             # Run ESLint on both projects
npm run format           # Format code (prettier) in both projects
npm run docker:up        # Start PostgreSQL container
npm run docker:down      # Stop PostgreSQL container
npm run docker:logs      # View PostgreSQL logs
```

### Backend Commands (run from backend/ directory)
```bash
npm run dev              # Start dev server with nodemon + ts-node (watches file changes)
npm run build            # Compile TypeScript to JavaScript (outputs to dist/)
npm run start            # Run compiled JavaScript from dist/
npm run lint             # Run ESLint on src/**/*.ts
npm run format           # Format with prettier
npm run migration:run    # Execute pending TypeORM migrations
npm run migration:revert # Revert the last migration
npm run delete:last-date # Custom script to delete last date's data
```

### Frontend Commands (run from frontend/ directory)
```bash
npm run dev              # Start Vite dev server (HMR enabled)
npm run build            # Build with Vite (outputs to dist/)
npm run preview          # Preview production build locally
npm run lint             # Run ESLint on source code
npm run typecheck        # Run TypeScript type checking (tsc --noEmit)
```

## Architecture Overview

### Backend Architecture

**Layered Design**:
- **Routes** (`src/routes/`): Express route handlers that define API endpoints. Routes are organized by domain (auth, users, projects, issues, projectColumns, taskStatus).
- **Services** (`src/services/`): Business logic layer that handles data manipulation and rules. Each service typically corresponds to an entity.
- **Entities** (`src/entities/`): TypeORM entity models that represent database tables. Define schema and relationships.
- **DTOs** (`src/dtos/`): Data transfer objects that shape request/response payloads, separate from entity models.
- **Middleware** (`src/middleware/`): Error handling middleware and other express middleware.

**Database**:
- Uses TypeORM as ORM (not synchronize mode - migrations-only approach)
- PostgreSQL database configured via environment variables
- Migrations stored in `src/migrations/` directory
- Database initialization happens on app startup via `initializeDatabase()` in `src/config/database.ts`

**API Routes**:
- `/api/health` - Health check
- `/api/auth` - Authentication endpoints (login, register, etc.)
- `/api/users` - User management
- `/api/projects` - Project management
- `/api/projects/*` - Project columns management (nested under projects)
- `/api/issues` - Issue/Task management
- `/api/task-status` - Task status tracking

### Frontend Architecture

**State Management**:
- **Zustand** (`src/stores/`): Global UI state (authStore for auth state, userStore for user data cache)
- **React Query**: Server state management and caching for API requests
- **React Router**: Client-side routing (note: TanStack Router is installed but React Router DOM is the primary router)

**Component Structure**:
- **Pages** (`src/pages/`): Full page components (LoginPage, RegisterPage, etc.) - typically connected to routes
- **Components** (`src/components/`): Reusable UI components (UserList, CreateUserForm, Layout, ProtectedRoute, etc.)
- **Hooks** (`src/hooks/`): Custom React hooks for data fetching and logic reuse (useUsers, useAuth, etc.)
- **Services** (`src/services/`): Axios-based API client that makes HTTP requests to backend

**UI Framework**: Ant Design for enterprise UI components

## Database Schema

Uses TypeORM entities to define schema. Key entities:
- **User**: User accounts with authentication (email, password via bcrypt)
- **Project**: Projects that contain issues
- **Issue**: Issues/tasks within projects (formerly called Tasks)
- **ProjectColumn**: Column definitions for projects (for kanban/board view)
- **TaskStatusUpdate**: Status tracking for issues

Migrations are applied automatically on backend startup or manually via `npm run migration:run`.

## Development Setup

1. **Prerequisites**:
   - Node.js 18+
   - Docker and Docker Compose
   - Environment files: `.env`, `backend/.env`, `frontend/.env`

2. **Initial Setup**:
   ```bash
   npm install                    # Install dependencies in all workspaces
   npm run docker:up              # Start PostgreSQL
   ```

3. **Running the Application**:
   ```bash
   npm run dev                    # Start backend and frontend together
   # Backend runs on http://localhost:3001
   # Frontend runs on http://localhost:5173
   ```

4. **After Database Schema Changes**:
   ```bash
   cd backend
   npm run migration:run          # Apply any pending migrations
   ```

## Environment Variables

### Root / Shared
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` - PostgreSQL connection
- `SERVER_PORT` - Backend server port (default 3001)
- `NODE_ENV` - Environment mode (development/production)

### Frontend
- `VITE_API_URL` - Backend API base URL (e.g., `http://localhost:3001/api`)

## Important Development Notes

- **TypeScript Configuration**: Backend uses `strict: false` for type checking (non-strict mode). Frontend uses `strict: true` (strict mode).
- **Database Migrations**: Always use TypeORM migrations for schema changes. Do not use `synchronize: true`.
- **npm Workspaces**: Packages are managed via npm workspaces. Run workspace-specific commands with `npm run [command] --workspace=backend` or `npm run [command] --workspace=frontend` from root.
- **Concurrent Development**: Use `npm run dev` from root to start both services simultaneously with concurrently.
- **CORS**: Backend has CORS enabled for frontend communication.
- **Authentication**: Uses bcrypt for password hashing and JWT-like patterns for auth tokens (check authService for details).
- **Error Handling**: Express error handler middleware in `src/middleware/errorHandler.ts` provides centralized error handling.
- **Validation**: Use DTOs to validate incoming request data before passing to services.

## Testing and Linting

- **Linting**: ESLint configured for both frontend and backend. Run `npm run lint` or fix issues with ESLint rules.
- **Type Checking**: TypeScript strict checking on frontend (`npm run typecheck`).
- **Testing**: No test framework currently configured. Tests can be added to individual packages as needed.

## Building for Production

**Backend**:
```bash
cd backend
npm run build              # Creates dist/ directory
npm run start              # Runs from compiled code
```

**Frontend**:
```bash
cd frontend
npm run build              # Creates dist/ directory with optimized build
# Serve the dist/ folder with a static server
```

## Docker

PostgreSQL is containerized and defined in `docker-compose.yml`. Uses postgres:16-alpine with volume for data persistence. Health checks are configured to verify the database is ready.

## AI Modes

### AI Architect Mode (CLAUDE_ARCHITECT.md)

For architecture, feature design, bug investigation, and code changes, follow `CLAUDE_ARCHITECT.md`.

**Use this mode when:**
- Designing new features
- Implementing code changes
- Investigating bugs
- Reviewing architecture
- Making architectural decisions

**Key principles:**
- Code is source of truth
- Wiki is model of understanding
- ADR captures decision history
- wiki/active.md maintains session continuity
- Always do impact analysis before implementation
- Synchronize wiki after changes

### Wiki Maintenance Mode (CLAUDE_WIKI.md)

For LLM Wiki knowledge system maintenance, follow `CLAUDE_WIKI.md`.

**Use this mode when:**
- Linting wiki structure
- Checking broken links
- Updating wiki index
- Maintaining wiki consistency
- Creating new wiki pages

### Predictive Architecture Mode (CLAUDE_PREDICTIVE.md)

For major features and risky code changes, follow `CLAUDE_PREDICTIVE.md`.

**Use this mode when:**
- Planning new features (before implementation)
- Adding new entities or changing domain model
- Modifying permissions/security
- Creating database migrations with data changes
- Making API contract changes

**Workflow:**
1. Generate **Predictive Risk Map** before coding
2. Get user approval on risks and preventive actions
3. Implement with preventive actions applied
4. Provide **Risk Closure Report** after completion

**Key benefit:** Prevent bugs, security issues, and technical debt BEFORE they appear in code.

### Product Mode (CLAUDE_PRODUCT.md)

For feature design and product decisions balancing user value with implementation complexity, follow `CLAUDE_PRODUCT.md`.

**Use this mode when:**
- Designing new features (what to build, not how)
- Making UX/flow decisions
- Choosing between implementation approaches
- Questioning feature value ("Is this actually needed?")
- User asks "How should we build this?"

**Workflow:**
1. **Understand** - Clarify user problem and current pain
2. **Evaluate** - Assess value (High/Medium/Low)
3. **Propose** - Max 2 options (simple vs flexible)
4. **Recommend** - Choose based on value/complexity balance
5. **Scope** - Define MVP (ship first) vs Later (defer)
6. **Impact** - Link to architecture (entities, API, permissions, risks)

**Key benefit:** Balance user value and engineering complexity. Ship simple solutions that solve real problems. Default to simple, iterate if proven valuable.

**Principles:** Simple > Perfect. Cut scope ruthlessly. Question value honestly. Think real scenarios, not hypotheticals.

### Team Mode (CLAUDE_TEAM.md)

For complex features and architecture decisions requiring multiple perspectives, follow `CLAUDE_TEAM.md`.

**Use this mode when:**
- Solution is unclear (multiple valid approaches)
- High stakes (security, data integrity, breaking changes)
- Complex features affecting multiple components
- Architecture decisions needed (entity design, API contracts, permissions)

**Roles (unified perspective, not separate agents):**
- **Architect** - Design, architecture fit, system impact, trade-offs
- **Reviewer** - Risks, edge cases, security, simplification opportunities
- **Implementer** - Practical steps, MVP scope, time estimates

**Workflow:**
1. Think as Architect (design solution)
2. Challenge as Reviewer (identify risks, suggest simplifications)
3. Ground as Implementer (concrete steps, realistic scope)
4. Synthesize into one coherent recommendation

**Key benefit:** Multiple perspectives catch blind spots. Quality filter before code. Prevents over-engineering and security gaps.

**Principles:** One brain, multiple viewpoints. Quality filter, not complexity theater. Decide, don't defer. Simple wins.

**Output:** Single structured analysis (Approach, Risks, Plan, Decision) - compact, not verbose.

### Execution Mode (CLAUDE_EXECUTION.md)

For implementing features and completing tasks step-by-step, follow `CLAUDE_EXECUTION.md`.

**Use this mode when:**
- Implementing features or bug fixes
- There's a clear plan ready to execute
- User says "реализуй это" / "implement this" / "давай сделаем"
- Action needed, not more analysis

**Workflow:**
1. **BREAKDOWN** - Create execution plan with concrete, small, verifiable steps
2. **EXECUTE** - Work step-by-step, mark completed (✅) immediately
3. **TRACK** - Update wiki/active.md and TodoWrite tool with progress
4. **VERIFY** - Check code compiles, types match, tests pass, multi-tenancy enforced
5. **COMPLETE** - Provide Execution Report (done, changed, checks, risks, wiki updates)

**Key benefit:** Delivery focus. Small completed steps > large incomplete work. Ship working code, not "almost works".

**Principles:** One step at a time. Verify continuously. Stick to plan. Finish fully or revert.

**Checks:** Multi-tenancy (company_id filters), Permissions (backend enforcement), Type safety (DTO ↔ frontend), State management (cache invalidation).

### Tech Lead Mode (CLAUDE_TECH_LEAD.md)

For strategic project management, technical leadership, and proactive system improvement, follow `CLAUDE_TECH_LEAD.md`.

**Use this mode when:**
- Session starts (analyze current state and suggest priorities)
- Task is completed (identify what's next)
- User asks "что дальше" / "what's next" / "roadmap"
- User needs help making architectural decisions
- Proactive scanning for technical debt and risks

**Workflow:**
1. **SCAN** - Analyze wiki/active.md, wiki/log.md, recent changes
2. **IDENTIFY** - Find technical problems, debt, gaps (🔴 Critical / 🟠 Important / 🟡 Nice to have)
3. **PRIORITIZE** - Focus on top 3 priorities with business impact
4. **PLAN** - Generate Tech Lead Plan with suggested next tasks
5. **GUIDE** - Provide clear direction with "why" and time estimates

**Key benefit:** Proactive technical leadership, not just reactive task execution. Claude manages system evolution, identifies priorities, and guides strategic decisions.

**Integration:** Tech Lead orchestrates other modes (delegates to Product → Predictive → Execution → Wiki based on priorities).

### Autonomous Loop (CLAUDE_AUTONOMOUS.md)

For continuous improvement through small, safe, incremental tasks with user approval, follow `CLAUDE_AUTONOMOUS.md`.

**Use this mode when:**
- User asks "запусти autonomous loop" / "что можно улучшить"
- After completing task (in closure: "Continue loop?")
- Session starts with no active work (wiki/active.md empty)

**Workflow:**
1. **SCAN** - Find ONE small task (10-30 min, safe boundaries)
2. **PROPOSE** - Present task with why, scope, risk, time estimate
3. **WAIT** - MUST wait for "да"/"yes"/"go" (never execute without approval)
4. **EXECUTE** - Use Predictive (if risky) + Execution modes
5. **CLOSE** - Report + suggest next task + ask "Continue?"

**Key benefit:** Continuous incremental improvement with safety. Always propose, never execute without confirmation.

**Safety:** ✅ Small fixes (filters, checks, indexes, cleanup). ❌ Large changes (domain model, migrations, breaking changes).

**Principles:** One task at a time. Always wait for approval. Small and safe only. Continuous improvement, not revolution.

### Governance Mode (CLAUDE_GOVERNANCE.md)

For quality control, standards enforcement, and preventing architecture degradation, follow `CLAUDE_GOVERNANCE.md`.

**Use this mode when:**
- Before committing changes (large changes, new entities, security modifications)
- After completing major task (feature, migration, refactor)
- Before PR/merge to main branch
- Periodic system review (every few days)

**What Governance checks:**
1. **Architecture** - Multi-tenancy, domain model integrity, no duplication
2. **Security** - Endpoint protection, permission checks, input sanitization
3. **Data integrity** - No orphans, cycle prevention, safe migrations
4. **API consistency** - Types match, no breaking changes, enum sync
5. **Code quality** - No obvious debt, readable, maintainable
6. **Wiki/ADR** - Decisions documented, wiki current, no contradictions

**Severity levels:**
- 🔴 **Violation** (must fix) - Security, multi-tenancy leak, data integrity risk
- 🟠 **Warning** (should fix) - Tech debt, missing docs, duplication
- 🟢 **Acceptable** (can proceed) - Follows standards, safe to commit

**Key benefit:** Prevent degradation over time. Catch high-impact issues before production. Maintain standards without blocking progress.

**Principles:** Fast movement with control. Focus high-impact, not nitpicks. Enable, don't block. Good enough > perfect but never shipped.

### Anti-Overengineering Guard (CLAUDE_GUARD.md)

For simplicity and preventing unnecessary complexity, follow `CLAUDE_GUARD.md`.

**Use this mode when:**
- Solution feels too complex
- Multiple approaches exist and unclear which is simpler
- Architecture discussions get heavy
- Before adding new "systems" or "modes"
- When considering "future-proofing"

**What it checks:**
1. Is there a real problem? (not hypothetical)
2. Is there a simpler solution?
3. Is complexity proportional to value?
4. Is this premature optimization?
5. Are we duplicating systems?

**Key benefit:** Prevents project from drowning in complexity. Keeps focus on shipping simple solutions that work.

**Principles:** Simple > Perfect. Cut scope ruthlessly. Question "enterprise" patterns. The best code is no code at all.

**Warning:** If you use Guard Mode more often than writing code, something went wrong. Guard itself must stay simple.

### Session Continuity (wiki/active.md)

`wiki/active.md` is automatically injected into every session via SessionStart hook. It maintains:
- Current active task and progress
- Recent learnings (last 7 days)
- Interrupted pipelines
- Critical context that must not be lost

**Managed by AI Architect Mode.** See CLAUDE_ARCHITECT.md for details on when and how to update.

**PreCompact Hook:** When context compaction warning appears, immediately save progress to wiki/active.md before continuing.

---

**Important:**
- не делай коммиты больше в этом проекте
- не нужно проверять через npm run dev