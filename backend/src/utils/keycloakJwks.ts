// SPDX-License-Identifier: AGPL-3.0-only

import jwksClient from 'jwks-rsa';

/**
 * JWKS client for fetching Keycloak public keys
 * Used to verify JWT tokens signed by Keycloak
 */
export const client = jwksClient({
  jwksUri: process.env.KEYCLOAK_JWKS_URI || 'http://localhost:8080/realms/ordix/protocol/openid-connect/certs',
  cache: true,
  cacheMaxEntries: 10,
  cacheMaxAge: 10 * 60 * 1000, // 10 minutes
  rateLimit: true,
  jwksRequestsPerMinute: 10,
});

/**
 * Get the signing key from JWKS by key ID
 * @param kid Key ID from JWT header
 * @returns Public key for verification
 */
export async function getSigningKey(kid: string): Promise<string> {
  try {
    const key = await client.getSigningKey(kid);
    return key.getPublicKey();
  } catch (error) {
    console.error('Failed to get signing key:', error);
    throw new Error('Failed to fetch public key from Keycloak');
  }
}
