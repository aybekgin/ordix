# ADR 002: Switch from Local Auth to Keycloak SSO

**Type**: Decision
**Created**: 2026-04-16
**Last Updated**: 2026-04-29
**Sources**: [wiki/raw/KEYCLOAK_INTEGRATION.md, wiki/raw/KEYCLOAK_SUMMARY.md, git log]
**Related**: [[Concepts/Authentication]] [[Entities/User]]

---

## Status

**ACCEPTED** - Implemented April 2026

## Context

Ordix initially used simple local authentication: username/password stored in User entity, bcrypt hashing, custom session/token management. As the system matured, several limitations emerged:

1. **No SSO**: Each application required separate login
2. **Manual user management**: No centralized user directory
3. **Limited OAuth2/OIDC support**: Integration with external identity providers difficult
4. **Security burden**: Team responsible for auth implementation, vulnerability patches
5. **No 2FA/MFA**: Would require custom implementation
6. **Growing requirements**: Enterprise customers demanding SSO, SAML, LDAP integration

## Decision

**Migrate to Keycloak** for identity and access management while maintaining backward compatibility with legacy local auth.

### Implementation Approach

**Hybrid authentication**:
- Keycloak primary (recommended for all new users)
- Legacy local auth preserved (existing users continue working)
- User entity extended with `keycloak_id` field

**Architecture**:
- **Frontend**: Public client (`ordix-web`) with PKCE authorization flow
- **Backend**: Confidential client (`ordix-api`) for service accounts
- **Token validation**: JWKS public key verification (not custom JWT signing)
- **Auto-provisioning**: First Keycloak login creates User record automatically

## Alternatives Considered

### 1. Continue with Local Auth + Add OAuth Libraries

**Pros**:
- Lower initial complexity
- No external dependencies
- Full control over auth flow

**Cons**:
- Still need to implement SSO, 2FA, SAML ourselves
- Security burden remains
- Does not solve centralized user management

**Rejected**: Too much custom development for enterprise-grade features.

### 2. Auth0 / Okta (Managed SaaS)

**Pros**:
- Zero infrastructure management
- Enterprise support
- Compliance certifications out of box

**Cons**:
- Monthly cost per user (expensive at scale)
- Vendor lock-in
- Data sovereignty concerns (user data on external servers)

**Rejected**: Cost and vendor lock-in outweighed convenience for self-hosted preference.

### 3. Keycloak (Selected)

**Pros**:
- Open source, self-hosted (no vendor lock-in)
- Full SSO/OAuth2/OIDC/SAML support
- Active community, RedHat backing
- 2FA, social login, LDAP/AD integration built-in
- Horizontal scalability
- No per-user cost

**Cons**:
- Infrastructure overhead (need to run Keycloak server)
- Learning curve for team
- Migration effort for existing users

**Selected**: Best balance of features, cost, and control.

## Consequences

### Positive

1. **SSO enabled**: Single login across Ordix and future applications
2. **Centralized user management**: Admin UI for user/role management
3. **OAuth2/OIDC compliance**: Easy third-party integrations
4. **Security offload**: Keycloak team handles auth vulnerabilities
5. **2FA ready**: Available immediately (Google Authenticator, SMS)
6. **Social login**: Google, GitHub, etc. with minimal config
7. **Audit logging**: Keycloak provides detailed auth event logs

### Negative

1. **Infrastructure complexity**: Must run Keycloak + PostgreSQL for Keycloak
2. **Additional failure point**: If Keycloak down, auth fails (mitigated by HA setup)
3. **Migration burden**: Need to link existing users to Keycloak accounts
4. **Learning curve**: Team needs to understand Keycloak concepts (realms, clients, roles)
5. **Hybrid mode complexity**: Two auth paths until full migration complete

### Neutral

1. **User entity unchanged**: Still stores local password (nullable for Keycloak-only users)
2. **Gradual rollout**: Can test Keycloak with subset of users before full switch
3. **Backward compatibility**: Existing local auth users unaffected

## Implementation Evidence

**Git commits**:
- Initial Keycloak integration (April 2026)
- Middleware for JWT validation via JWKS
- Frontend initAuth with PKCE flow
- Auto-provisioning logic for Keycloak users

**Files created**:
- `backend/src/middleware/keycloakAuthMiddleware.ts`
- `backend/src/utils/keycloakJwks.ts`
- `backend/src/utils/keycloakTokenVerifier.ts`
- `frontend/src/auth/keycloak.ts`
- `frontend/src/auth/initAuth.ts`

**Migration**:
- Added `User.keycloak_id` field (nullable)
- Created Keycloak realm config (`docker/keycloak/realm-config/ordix-realm.json`)
- Two clients: `ordix-web` (public), `ordix-api` (confidential)

**Deployment**: Docker Compose with Keycloak service (port 8080)

## Migration Plan

**Phase 1** (Complete): Infrastructure + Hybrid Mode
- ✅ Deploy Keycloak
- ✅ Create clients
- ✅ Implement JWKS validation
- ✅ Add `keycloak_id` to User schema
- ✅ Auto-provisioning on first Keycloak login

**Phase 2** (In Progress): User Migration
- Create Keycloak accounts for existing users
- Link via `keycloak_id` (admin script or self-service)
- Encourage users to switch to SSO

**Phase 3** (Future): Full Cutover
- Make `User.password` nullable
- Remove legacy auth endpoints
- Keycloak-only mode

## Cross-References

- **Implementation**: [[Concepts/Authentication]]
- **Entity changes**: [[Entities/User]] (keycloak_id field)
- **Mentioned in**: [[Architecture/Project-Overview]]

## Open Questions

- **Migration tooling**: Should we build self-service Keycloak account linking UI?
- **Realm strategy**: Single realm or realm-per-company for multi-tenancy?
- **HA setup**: How to run Keycloak in production (multiple replicas, shared DB)?
- **Backup auth**: If Keycloak down, emergency fallback to local auth or full outage acceptable?

## Changelog

- **2026-04-16**: Keycloak integration completed
- **2026-04-29**: ADR documented in wiki
