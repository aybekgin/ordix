// SPDX-License-Identifier: AGPL-3.0-only

import keycloak from './keycloak';

/**
 * Fetch wrapper that automatically adds Keycloak access token to requests
 * Use this instead of regular fetch for authenticated API calls
 *
 * @param input - URL or Request object
 * @param init - RequestInit options
 * @returns Promise<Response>
 *
 * @example
 * ```ts
 * const response = await apiFetch('/api/users');
 * const users = await response.json();
 * ```
 */
export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  if (!keycloak.token) {
    throw new Error('No access token available. User may not be authenticated.');
  }

  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${keycloak.token}`);
  headers.set('Content-Type', 'application/json');

  return fetch(input, {
    ...init,
    headers,
  });
}

/**
 * Get current user information from Keycloak token
 */
export function getCurrentUser() {
  if (!keycloak.tokenParsed) {
    return null;
  }

  return {
    id: keycloak.tokenParsed.sub,
    username: keycloak.tokenParsed.preferred_username,
    email: keycloak.tokenParsed.email,
    emailVerified: keycloak.tokenParsed.email_verified,
    name: keycloak.tokenParsed.name,
    roles: keycloak.tokenParsed.realm_access?.roles || [],
  };
}

/**
 * Check if user has a specific role
 */
export function hasRole(role: string): boolean {
  return keycloak.hasRealmRole(role);
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(roles: string[]): boolean {
  return roles.some((role) => keycloak.hasRealmRole(role));
}

/**
 * Logout user
 */
export async function logout(): Promise<void> {
  await keycloak.logout({
    redirectUri: window.location.origin,
  });
}
