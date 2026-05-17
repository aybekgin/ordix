// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Keycloak Admin REST API client.
 *
 * Uses master-realm admin credentials via the built-in `admin-cli` client.
 * Token is cached in-process and refreshed before expiry.
 *
 * For prod, swap to a dedicated service-account client with `manage-users` role.
 */

const KC_URL = (process.env.KEYCLOAK_URL || 'http://keycloak:8080').replace(/\/$/, '');
const KC_REALM = process.env.KEYCLOAK_REALM || 'ordix';
const KC_ADMIN_USERNAME = process.env.KEYCLOAK_ADMIN_USERNAME || process.env.KEYCLOAK_ADMIN || 'admin';
const KC_ADMIN_PASSWORD = process.env.KEYCLOAK_ADMIN_PASSWORD || 'admin';

const TOKEN_REFRESH_LEEWAY_MS = 5_000;

let cachedToken: { value: string; expiresAt: number } | null = null;

export class KeycloakConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'KeycloakConflictError';
  }
}

export class KeycloakAdminError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'KeycloakAdminError';
    this.status = status;
  }
}

async function getAdminToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + TOKEN_REFRESH_LEEWAY_MS) {
    return cachedToken.value;
  }

  const res = await fetch(`${KC_URL}/realms/master/protocol/openid-connect/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'password',
      client_id: 'admin-cli',
      username: KC_ADMIN_USERNAME,
      password: KC_ADMIN_PASSWORD,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new KeycloakAdminError(
      `Keycloak admin token request failed: ${res.status} ${text}`,
      res.status,
    );
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

export interface CreateKeycloakUserInput {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  temporaryPassword: string;
}

/**
 * Creates a user in Keycloak with a temporary password and the UPDATE_PASSWORD
 * required action — Keycloak will force the user to change their password on
 * first login.
 *
 * Returns the Keycloak user UUID (extracted from the Location header).
 * Throws KeycloakConflictError on 409 (username/email collision).
 */
export async function createKeycloakUser(input: CreateKeycloakUserInput): Promise<string> {
  const token = await getAdminToken();

  const res = await fetch(`${KC_URL}/admin/realms/${KC_REALM}/users`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username: input.username,
      email: input.email,
      firstName: input.firstName,
      lastName: input.lastName,
      enabled: true,
      emailVerified: false,
      requiredActions: ['UPDATE_PASSWORD'],
      credentials: [
        {
          type: 'password',
          value: input.temporaryPassword,
          temporary: true,
        },
      ],
    }),
  });

  if (res.status === 201) {
    const location = res.headers.get('Location');
    if (!location) {
      throw new KeycloakAdminError('Keycloak did not return Location header', 500);
    }
    const keycloakId = location.split('/').pop();
    if (!keycloakId) {
      throw new KeycloakAdminError(`Cannot parse keycloak id from Location: ${location}`, 500);
    }
    return keycloakId;
  }

  const text = await res.text();
  if (res.status === 409) {
    throw new KeycloakConflictError(`Keycloak user already exists: ${text}`);
  }
  throw new KeycloakAdminError(`Keycloak create user failed: ${res.status} ${text}`, res.status);
}

/**
 * Disables a user in Keycloak (sets enabled=false). Used on soft-delete so the
 * user can no longer obtain a token. 404 is treated as a no-op.
 */
export async function disableKeycloakUser(keycloakId: string): Promise<void> {
  const token = await getAdminToken();

  const res = await fetch(`${KC_URL}/admin/realms/${KC_REALM}/users/${keycloakId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ enabled: false }),
  });

  if (res.status === 204 || res.status === 404) return;

  const text = await res.text();
  throw new KeycloakAdminError(`Keycloak disable user failed: ${res.status} ${text}`, res.status);
}
