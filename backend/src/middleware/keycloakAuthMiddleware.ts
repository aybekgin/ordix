import { Request, Response, NextFunction } from 'express';
import { verifyKeycloakToken, KeycloakTokenPayload } from '../utils/keycloakTokenVerifier';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';

/**
 * Extend Express Request to include user information from Keycloak token
 */
declare global {
  namespace Express {
    interface Request {
      keycloakUser?: {
        sub: string; // User ID from Keycloak
        username?: string; // Preferred username
        email?: string; // Email address
        emailVerified?: boolean; // Email verification status
        name?: string; // Full name
        roles: string[]; // Realm-level roles
        raw: KeycloakTokenPayload; // Full token payload for advanced use
      };
      ordixUser?: User; // User entity from ordix_db (linked by keycloak_id)
    }
  }
}

/**
 * Middleware to verify Keycloak JWT token
 * Validates token signature, issuer, expiration, and authorized party
 * Adds user information to req.keycloakUser
 *
 * @example
 * ```ts
 * app.get('/api/protected', keycloakAuthMiddleware, (req, res) => {
 *   const userId = req.keycloakUser?.sub;
 *   const roles = req.keycloakUser?.roles || [];
 *   // ...
 * });
 * ```
 */
export async function keycloakAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();

    if (!token) {
      res.status(401).json({ error: 'Token is empty' });
      return;
    }

    // Verify token using JWKS from Keycloak
    const payload = await verifyKeycloakToken(token);

    // Extract realm-level roles
    const realmRoles = payload.realm_access?.roles || [];

    // Attach user info to request
    req.keycloakUser = {
      sub: payload.sub,
      username: payload.preferred_username,
      email: payload.email,
      emailVerified: payload.email_verified,
      name: payload.name,
      roles: realmRoles,
      raw: payload,
    };

    // Try to load user from ordix_db by keycloak_id
    // This links Keycloak authentication with our business logic (companies, projects, roles)
    try {
      const userRepository = AppDataSource.getRepository(User);
      const user = await userRepository.findOne({
        where: { keycloak_id: payload.sub },
        relations: ['primaryCompany'],
      });

      if (user) {
        req.ordixUser = user;
      } else {
        console.warn(`User with keycloak_id ${payload.sub} not found in ordix_db. This may indicate the user has not been migrated yet.`);
      }
    } catch (dbError: any) {
      // Don't fail authentication if database lookup fails
      // This allows Keycloak auth to work even if ordix_db is temporarily unavailable
      console.error('Failed to load user from ordix_db:', dbError.message);
    }

    next();
  } catch (error: any) {
    console.error('Keycloak token verification failed:', error.message);
    res.status(401).json({
      error: 'Invalid or expired token',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}

/**
 * Middleware to check if user has required role
 * Must be used after keycloakAuthMiddleware
 *
 * @param role - Required role name
 * @example
 * ```ts
 * app.delete('/api/admin/users/:id',
 *   keycloakAuthMiddleware,
 *   requireRole('admin'),
 *   deleteUserHandler
 * );
 * ```
 */
export function requireRole(role: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.keycloakUser) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    if (!req.keycloakUser.roles.includes(role)) {
      res.status(403).json({
        error: 'Insufficient permissions',
        required: role,
        userRoles: req.keycloakUser.roles,
      });
      return;
    }

    next();
  };
}

/**
 * Middleware to check if user has any of the required roles
 * Must be used after keycloakAuthMiddleware
 *
 * @param roles - Array of acceptable role names
 * @example
 * ```ts
 * app.get('/api/projects',
 *   keycloakAuthMiddleware,
 *   requireAnyRole(['admin', 'user']),
 *   getProjectsHandler
 * );
 * ```
 */
export function requireAnyRole(roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.keycloakUser) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const hasRole = roles.some((role) => req.keycloakUser!.roles.includes(role));

    if (!hasRole) {
      res.status(403).json({
        error: 'Insufficient permissions',
        requiredAny: roles,
        userRoles: req.keycloakUser.roles,
      });
      return;
    }

    next();
  };
}

/**
 * Middleware to ensure user exists in ordix_db
 * Must be used after keycloakAuthMiddleware
 * Use this for endpoints that require access to business logic (companies, projects, etc.)
 *
 * @example
 * ```ts
 * app.get('/api/projects',
 *   keycloakAuthMiddleware,
 *   requireOrdixUser,
 *   getProjectsHandler
 * );
 * ```
 */
export function requireOrdixUser(req: Request, res: Response, next: NextFunction) {
  if (!req.keycloakUser) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  if (!req.ordixUser) {
    res.status(403).json({
      error: 'User not found in Ordix database',
      details: 'Your Keycloak account is not linked to an Ordix user. Please contact your administrator.',
      keycloakId: req.keycloakUser.sub,
    });
    return;
  }

  next();
}
