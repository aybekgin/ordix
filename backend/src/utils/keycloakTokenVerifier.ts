// SPDX-License-Identifier: AGPL-3.0-only

import jwt, { JwtHeader, SigningKeyCallback } from 'jsonwebtoken';
import { getSigningKey } from './keycloakJwks';

/**
 * Keycloak Access Token Payload structure
 */
export type KeycloakTokenPayload = {
  sub: string; // Subject (user ID)
  exp: number; // Expiration time
  iat: number; // Issued at
  iss: string; // Issuer
  aud?: string | string[]; // Audience
  azp?: string; // Authorized party (client ID)
  preferred_username?: string; // Username
  email?: string; // Email
  email_verified?: boolean; // Email verification status
  name?: string; // Full name
  given_name?: string; // First name
  family_name?: string; // Last name
  realm_access?: {
    roles?: string[]; // Realm-level roles
  };
  resource_access?: Record<
    string,
    {
      roles?: string[]; // Client-level roles
    }
  >;
};

/**
 * Callback function to get the public key for JWT verification
 */
function getKey(header: JwtHeader, callback: SigningKeyCallback) {
  if (!header.kid) {
    callback(new Error('Missing kid in JWT header'));
    return;
  }

  getSigningKey(header.kid)
    .then((key) => callback(null, key))
    .catch((err) => callback(err));
}

/**
 * Verify Keycloak access token
 * Validates signature, issuer, expiration, and authorized party (azp)
 *
 * @param token - JWT access token from Keycloak
 * @returns Decoded token payload
 * @throws Error if token is invalid
 */
export function verifyKeycloakToken(token: string): Promise<KeycloakTokenPayload> {
  return new Promise((resolve, reject) => {
    const expectedIssuer = process.env.KEYCLOAK_ISSUER || 'http://localhost:8080/realms/ordix';
    const expectedAzp = process.env.KEYCLOAK_EXPECTED_AZP || 'ordix-web';

    jwt.verify(
      token,
      getKey,
      {
        algorithms: ['RS256'],
        issuer: expectedIssuer,
      },
      (err, decoded) => {
        if (err) {
          reject(err);
          return;
        }

        const payload = decoded as KeycloakTokenPayload;

        // Verify authorized party (client ID) - important for security
        if (expectedAzp && payload.azp !== expectedAzp) {
          reject(new Error(`Unexpected azp: ${payload.azp}. Expected: ${expectedAzp}`));
          return;
        }

        resolve(payload);
      }
    );
  });
}
