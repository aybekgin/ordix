# Authentication

**Type**: Concept
**Created**: 2026-04-29
**Last Updated**: 2026-04-29
**Sources**: [wiki/raw/KEYCLOAK_SUMMARY.md, backend/src/middleware/keycloakAuthMiddleware.ts, backend/src/utils/keycloakTokenVerifier.ts]
**Related**: [[Entities/User]] [[Concepts/Permissions]] [[Decisions/002-Switch-to-Keycloak]]

---

## Summary

Ordix uses **hybrid authentication**: Keycloak SSO for new deployments + legacy local password auth for backward compatibility. The system validates JWT tokens via JWKS public key verification (not custom JWT generation). Frontend uses public client (PKCE), backend uses confidential client for service-to-service auth.

## Architecture

**Two authentication modes coexist**:

1. **Keycloak SSO** (primary, recommended)
   - Frontend: Public client `ordix-web` with PKCE S256
   - Backend: Confidential client `ordix-api` for service accounts
   - Token validation: JWKS public key verification
   - Auto token refresh in frontend

2. **Legacy local auth** (backward compatibility)
   - Username/password stored in User entity
   - bcrypt password hashing
   - Session-based or custom token (implementation unclear from sources)

## Keycloak Integration

### Frontend Flow

```
1. User visits app → initAuth()
2. No token → redirect to Keycloak login
3. User authenticates at Keycloak
4. Keycloak redirects back with authorization code
5. Frontend exchanges code for tokens (PKCE)
6. Access token stored, added to all API requests
7. Refresh token used to get new access token before expiry
```

**Key files**:
- `frontend/src/auth/keycloak.ts` - Keycloak instance
- `frontend/src/auth/initAuth.ts` - Initialization + auto-refresh
- `frontend/src/auth/apiFetch.ts` - Fetch wrapper with token injection

### Backend Validation

```
1. Request arrives with Authorization: Bearer <token>
2. Middleware extracts token
3. Fetch Keycloak's JWKS (public keys)
4. Verify JWT signature using JWKS
5. Extract claims: sub (user ID), realm roles, client roles
6. Look up User by keycloak_id = sub
7. If not found → auto-create User from Keycloak data
8. Attach user to req.user for downstream handlers
```

**Key files**:
- `backend/src/middleware/keycloakAuthMiddleware.ts` - Auth middleware + RBAC
- `backend/src/utils/keycloakJwks.ts` - JWKS client
- `backend/src/utils/keycloakTokenVerifier.ts` - JWT validation logic

### Security Model

- **Public client** (`ordix-web`): No client secret, uses PKCE to prevent authorization code interception
- **Confidential client** (`ordix-api`): Has client secret, used for backend-to-backend calls (if needed)
- **No custom JWT generation**: Backend does NOT sign its own tokens - relies entirely on Keycloak's tokens
- **Token validation**: Cryptographic signature check via JWKS, not secret-based HMAC

## User Provisioning

**Keycloak user login**:
1. JWT contains `sub` claim (Keycloak user ID)
2. Backend looks up `User.keycloak_id = sub`
3. If found → authenticate as that user
4. If not found → create new User record:
   ```typescript
   User.create({
     keycloak_id: jwt.sub,
     email: jwt.email,
     name: jwt.name || jwt.preferred_username,
     account: jwt.preferred_username,
     password: null,  // No local password for Keycloak users
   })
   ```
5. Return user context

**Implication**: First Keycloak login auto-provisions user. No manual user creation needed.

## Legacy Auth (Pre-Keycloak)

**How it works** (inferred from entity schema):
1. User submits `account` + `password`
2. Backend looks up User by `account`
3. Compares bcrypt hash of submitted password with `User.password`
4. If match → generate session/token
5. Return auth token

**Status**: Implementation details not in reviewed sources (authService.ts not read). Likely still functional for users without `keycloak_id`.

## Migration Strategy

See [[Decisions/002-Switch-to-Keycloak]] for full ADR.

**Current state**: Hybrid mode
- New users: Keycloak-only (password field null)
- Existing users: Local auth still works (non-null password)
- Gradual migration: Users switch to Keycloak on next login (admin creates Keycloak account, links via `keycloak_id`)

**Complete migration**: Set `User.password` nullable, remove legacy auth code.

## Token Lifecycle

**Access token**:
- Short-lived (typically 5-15 minutes)
- Used for API auth
- Validated via JWKS on every request

**Refresh token**:
- Long-lived (hours to days)
- Used to obtain new access token
- Frontend auto-refreshes before access token expires

**Logout**:
- Frontend clears tokens
- Backend does NOT track sessions (stateless JWT validation)
- Keycloak session invalidation (if using Keycloak logout endpoint)

## Cross-References

- **Uses**: [[Entities/User]] (keycloak_id mapping), [[Concepts/Permissions]] (role extraction from JWT)
- **Used by**: All API routes (via middleware)
- **Mentioned in**: [[Architecture/Project-Overview]], [[Decisions/002-Switch-to-Keycloak]]

## Open Questions

- How is legacy auth token generated? (authService.ts not reviewed - JWT, session cookie, custom?)
- What happens if Keycloak is down? Fallback to local auth or full outage?
- Token refresh: Does frontend proactively refresh or wait for 401? (initAuth.ts suggests proactive)
- User deletion in Keycloak: Webhook to update Ordix? Currently no sync mechanism mentioned.
- Multi-tenancy: Keycloak realm per company or shared realm? (Unclear from sources)
- Client secret rotation: How to update `ordix-api` client secret without downtime?

## Changelog

- **2026-04-29**: Initial wiki page created from KEYCLOAK_SUMMARY.md and backend auth code
