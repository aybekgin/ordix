import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JWTPayload } from '../utils/jwtUtils';
import { verifyKeycloakToken } from '../utils/keycloakTokenVerifier';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';

/**
 * Hybrid authentication middleware
 * Supports both legacy JWT tokens and Keycloak tokens
 * Tries Keycloak first, falls back to legacy JWT
 */
export const authMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      res.status(401).json({ error: 'No authorization header provided' });
      return;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      res.status(401).json({ error: 'Invalid authorization header format. Use: Bearer <token>' });
      return;
    }

    const token = parts[1];

    // Try Keycloak token first
    try {
      const keycloakPayload = await verifyKeycloakToken(token);

      // Extract realm-level roles
      const realmRoles = keycloakPayload.realm_access?.roles || [];

      // Attach Keycloak user info to request
      req.keycloakUser = {
        sub: keycloakPayload.sub,
        username: keycloakPayload.preferred_username,
        email: keycloakPayload.email,
        emailVerified: keycloakPayload.email_verified,
        name: keycloakPayload.name,
        roles: realmRoles,
        raw: keycloakPayload,
      };

      // Try to load user from ordix_db by keycloak_id
      try {
        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({
          where: { keycloak_id: keycloakPayload.sub },
          relations: ['primaryCompany'],
        });

        if (user) {
          req.ordixUser = user;
          // For backward compatibility with legacy code
          req.userId = user.id;
        } else {
          console.warn(`User with keycloak_id ${keycloakPayload.sub} not found in ordix_db`);
        }
      } catch (dbError: any) {
        console.error('Failed to load user from ordix_db:', dbError.message);
      }

      next();
      return;
    } catch (keycloakError) {
      // Keycloak verification failed, try legacy JWT
      try {
        const payload: JWTPayload = verifyAccessToken(token);
        req.user = payload;
        req.userId = payload.userId;
        next();
        return;
      } catch (legacyError) {
        // Both failed
        throw new Error('Invalid token: not a valid Keycloak or legacy JWT token');
      }
    }
  } catch (error) {
    if (error instanceof Error) {
      res.status(401).json({ error: error.message });
    } else {
      res.status(401).json({ error: 'Authentication failed' });
    }
  }
};

/**
 * Optional hybrid authentication middleware
 * Supports both legacy JWT tokens and Keycloak tokens
 * Does not fail if no token or invalid token
 */
export const optionalAuthMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      next();
      return;
    }

    const parts = authHeader.split(' ');
    if (parts.length === 2 && parts[0] === 'Bearer') {
      const token = parts[1];

      // Try Keycloak token first
      try {
        const keycloakPayload = await verifyKeycloakToken(token);

        // Extract realm-level roles
        const realmRoles = keycloakPayload.realm_access?.roles || [];

        // Attach Keycloak user info to request
        req.keycloakUser = {
          sub: keycloakPayload.sub,
          username: keycloakPayload.preferred_username,
          email: keycloakPayload.email,
          emailVerified: keycloakPayload.email_verified,
          name: keycloakPayload.name,
          roles: realmRoles,
          raw: keycloakPayload,
        };

        // Try to load user from ordix_db by keycloak_id
        try {
          const userRepository = AppDataSource.getRepository(User);
          const user = await userRepository.findOne({
            where: { keycloak_id: keycloakPayload.sub },
            relations: ['primaryCompany'],
          });

          if (user) {
            req.ordixUser = user;
            // For backward compatibility with legacy code
            req.userId = user.id;
          }
        } catch (dbError: any) {
          // Silently fail for optional auth
        }
      } catch (keycloakError) {
        // Keycloak verification failed, try legacy JWT
        try {
          const payload: JWTPayload = verifyAccessToken(token);
          req.user = payload;
          req.userId = payload.userId;
        } catch (legacyError) {
          // Both failed, but it's optional so continue
        }
      }
    }

    next();
  } catch (error) {
    next();
  }
};
