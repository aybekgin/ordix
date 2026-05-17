# Contributing to Ordix

Thanks for your interest in contributing to Ordix. This document explains how to propose changes and the legal terms under which contributions are accepted.

## Quick Start

1. Fork the repository and create a feature branch from `main`.
2. Make sure you can build and run the project locally — see `README.md`.
3. Follow the existing code style (`npm run lint`, `npm run format`).
4. Commit your changes with clear messages (English or Russian).
5. Open a Pull Request against `main`.

## Pull Request Checklist

- [ ] PR title is concise and describes the change.
- [ ] Description explains the **why**, not only the **what**.
- [ ] `npm run lint` and `npm run typecheck` pass (where applicable).
- [ ] No secrets, `.env` files, large binaries, or generated artifacts are committed.
- [ ] New source files include the SPDX header (see below).
- [ ] You have signed the CLA (see below).

## License of Contributions

Ordix is licensed under the **GNU Affero General Public License v3.0 only** (AGPL-3.0-only). By contributing, you agree your contribution will be released under the same license.

### SPDX Headers

Every new source file (`.ts`, `.tsx`) must start with:

```ts
// SPDX-License-Identifier: AGPL-3.0-only
```

Use the existing files as a reference.

## Contributor License Agreement (CLA)

To accept your contribution we require you to sign the [Contributor License Agreement](./CLA.md).

The CLA grants **Ginayah Group LLP** the right to relicense the project in the future (for example, to offer commercial dual licensing) while preserving the open-source release under AGPL-3.0. You keep the copyright in your contribution.

### How to sign

- **Individuals:** read [`CLA.md`](./CLA.md), then in your first Pull Request add a comment with the line:
  ```
  I have read the CLA Document and I hereby sign the CLA.
  Full name: <Your Name>
  GitHub: @<your-github-handle>
  Email: <your-email>
  Date: <YYYY-MM-DD>
  ```
- **Companies / legal entities:** email `aybek.gin@gmail.com` to receive the Entity CLA for signature before contributing on behalf of the entity.

A maintainer will confirm acceptance on the PR. Until the CLA is signed, PRs cannot be merged.

## Code of Conduct

Be respectful. Harassment, personal attacks, and discrimination are not tolerated. Report incidents to `aybek.gin@gmail.com`.

## Reporting Security Issues

**Do not** open public issues for security vulnerabilities. See [`SECURITY.md`](./SECURITY.md) for the private disclosure process.

## Questions

Open a GitHub Discussion or email `aybek.gin@gmail.com`.
