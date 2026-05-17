# Security Policy

## Supported Versions

Ordix is in early development (0.x). Only the latest release on the `main` branch receives security fixes.

| Version | Supported |
| ------- | --------- |
| 0.1.x   | ✅        |
| < 0.1   | ❌        |

## Reporting a Vulnerability

**Do not open a public GitHub issue for security problems.**

Report vulnerabilities privately by email to:

**aybek.gin@gmail.com**

Please include:

- A description of the issue and its impact.
- Steps to reproduce (proof of concept if possible).
- The affected version / commit SHA.
- Your name and contact details if you want public credit.

You may encrypt sensitive reports with PGP on request.

## Response Process

- **Acknowledgement:** within 5 business days of your report.
- **Initial assessment:** within 14 days.
- **Fix target:** within 90 days for confirmed vulnerabilities, sooner for critical issues.
- **Disclosure:** coordinated public disclosure after a fix is released. We credit reporters unless anonymity is requested.

## Scope

In scope:

- The Ordix backend (`backend/`) and frontend (`frontend/`) source code in this repository.
- The default Docker Compose configuration shipped in `docker-compose.yml`.

Out of scope:

- Third-party dependencies (report upstream).
- Self-hosted deployments using modified or outdated builds.
- Social engineering, physical attacks, denial of service via traffic volume.

Thank you for helping keep Ordix and its users safe.
