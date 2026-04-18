# User Migration to Keycloak

## Overview

This directory contains scripts for migrating existing users from `ordix_db` to Keycloak identity provider.

## Migration Script: `migrateUsersToKeycloak.ts`

### What it does

1. Reads all users from `ordix_db.users` table
2. Creates corresponding users in Keycloak realm `ordix`
3. Sets temporary password `ChangeMe2024!` (must be changed on first login)
4. Links users by updating `keycloak_id` column in `ordix_db`
5. Handles edge cases:
   - Skips users already migrated (have `keycloak_id`)
   - Links existing Keycloak users if username already exists

### Prerequisites

1. **Database migration applied**:
   ```bash
   cd backend
   npm run migration:run
   ```

2. **Keycloak running**:
   ```bash
   docker-compose up -d keycloak
   ```

3. **Keycloak CLI authenticated**:
   ```bash
   docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh config credentials \
     --server http://localhost:8080 \
     --realm master \
     --user admin \
     --password admin
   ```

### Running the migration

```bash
cd backend
npx ts-node src/scripts/migrateUsersToKeycloak.ts
```

### Migration output

The script provides detailed progress information:

```
🚀 Starting user migration to Keycloak...
✅ Database connection established
📊 Found 4 users to migrate

👤 Processing: John Doe (john@example.com)
   ✅ Created in Keycloak (ID: abc-123...)
   🔒 Set temporary password: ChangeMe2024!
   💾 Updated ordix_db with keycloak_id

============================================================
📈 Migration Summary:
============================================================
✅ Successfully migrated: 3
⏭️  Already migrated:     1
❌ Errors:               0
📊 Total users:          4
============================================================
```

### Default credentials

After migration, all users can login with:
- **Username**: Their `account` field from `ordix_db` (e.g., `admin`, `testuser`)
- **Password**: `ChangeMe2024!`
- **Note**: Users MUST change password on first login

### User notification template

After successful migration, notify users:

```
Subject: Ordix - Authentication System Migration

Dear [User Name],

We have migrated our authentication system to Keycloak for improved security.

Your temporary login credentials:
- Username: [account]
- Password: ChangeMe2024!

Please login at [URL] and change your password immediately.
The system will prompt you to set a new password on first login.

Best regards,
Ordix Team
```

## Troubleshooting

### "User exists with same username"

This means the user already exists in Keycloak. The script will automatically:
1. Find the existing Keycloak user by username
2. Link it to ordix_db by updating `keycloak_id`

### "User not found in Ordix database"

When a user authenticates via Keycloak but `req.ordixUser` is `null`, it means:
- User exists in Keycloak but not in `ordix_db`
- OR `keycloak_id` column is not set for this user

Solution: Run the migration script again.

### Database connection fails

Ensure environment variables are set:
- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `KEYCLOAK_REALM` (default: `ordix`)

## Post-migration tasks

1. **Test login**: Verify a few users can login with temporary password
2. **Test password change**: Ensure password change flow works
3. **Update routes**: Apply `keycloakAuthMiddleware` to protected endpoints
4. **Monitor logs**: Check backend logs for any authentication issues
5. **Notify users**: Send credentials to all migrated users

## Middleware usage

After migration, use these middleware functions:

```typescript
import {
  keycloakAuthMiddleware,
  requireOrdixUser,
  requireRole,
  requireAnyRole,
} from '../middleware/keycloakAuthMiddleware';

// Basic Keycloak authentication
app.get('/api/profile', keycloakAuthMiddleware, handler);

// Require user exists in ordix_db (for business logic)
app.get('/api/projects', keycloakAuthMiddleware, requireOrdixUser, handler);

// Require specific role
app.delete('/api/admin/users/:id',
  keycloakAuthMiddleware,
  requireRole('admin'),
  handler
);

// In handler, access user data:
function handler(req, res) {
  const keycloakUser = req.keycloakUser; // From token
  const user = req.ordixUser; // From ordix_db
  const companyId = user.primary_company_id;
  // ...
}
```

## Security notes

- Default password is weak and temporary only
- Email verification is disabled (can be enabled in Keycloak admin console)
- Users MUST change password on first login (`--temporary` flag)
- Passwords are NOT migrated from ordix_db (no way to decrypt bcrypt hashes)
- Consider enabling 2FA in Keycloak for additional security
