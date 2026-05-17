# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial public open-source release under AGPL-3.0-only.
- `LICENSE`, `COPYRIGHT`, `SECURITY.md`, `CONTRIBUTING.md`, `CLA.md`, `CODE_OF_CONDUCT.md`.
- SPDX license identifiers on all `.ts` / `.tsx` sources.
- CORS allowlist via `CORS_ORIGINS` env variable.
- Rate limiting on `/api/auth/{login,register,refresh}` via `express-rate-limit`.
- GitHub Actions CI workflow (lint + typecheck + build) for backend and frontend.
- Dependabot configuration for weekly dependency updates.
- Issue templates and pull-request template.

### Changed
- Backend `tsconfig.json`: enabled `strict: true`.
- ESLint config migrated to flat config (v9) on backend; frontend ESLint extended to lint TypeScript sources.
- `package.json`: `license` set to `AGPL-3.0-only`, version reset to `0.1.0`.
- Frontend passes `tsc --noEmit` under `strict: true`: ~49 pre-existing strict-mode type errors were fixed (Dispatch propagation, null narrowing, missing imports, type drift) without altering runtime behavior.

### Removed
- Outdated frontend/backend test suites (Vitest configs and `__tests__` directories).
- `MOCK_DATA` fallback in `useProjectData` hook.
- Refresh-token / access-token console logs from frontend auth bootstrap.

### Security
- Patched 7 npm advisories (axios, vite, lodash, brace-expansion, picomatch, uuid, follow-redirects) via `npm audit fix`.
- Removed token logging from `frontend/src/auth/initAuth.ts`.

### Fixed
- `DelegateModal`: missing `Select` import (component was broken at runtime).
- `IssueTableRow`: corrected `update.author_id` access to `update.author?.id`.
- `useUsers` / `userStore`: user IDs typed as `string` (UUID) instead of `number`.
- `SprintDetailsPage`: `issue.name` corrected to `issue.question`; `ProjectPermission.VIEWER` enum used instead of string literal.
- `useCellEditor.handleCellChange`: pass missing `todayStr` argument to `updateIssueUpdateByDate`.
- Backend admin endpoint added: `DELETE /api/admin/users/:userId` (soft-delete for company owners).

[Unreleased]: https://github.com/aybekkokanbekov/ordix/compare/HEAD...HEAD
