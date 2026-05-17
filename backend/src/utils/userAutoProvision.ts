// SPDX-License-Identifier: AGPL-3.0-only

import { IsNull, Repository } from 'typeorm';
import { User } from '../entities/User';
import { KeycloakTokenPayload } from './keycloakTokenVerifier';

/**
 * Resolve a Keycloak-authenticated user to an Ordix `users` row.
 *
 * Lookup order:
 *   1. by keycloak_id (already linked)
 *   2. by email (existing user without keycloak_id — link it)
 *   3. fall back to INSERT (auto-provision from JWT claims)
 *
 * Soft-deleted users (deleted_at IS NOT NULL) are ignored — they require admin
 * restoration before they can authenticate again.
 */
export async function resolveOrProvisionUser(
  userRepository: Repository<User>,
  payload: KeycloakTokenPayload,
): Promise<User | null> {
  // 1. Existing link by keycloak_id.
  const byKeycloakId = await userRepository.findOne({
    where: { keycloak_id: payload.sub, deleted_at: IsNull() },
  });
  if (byKeycloakId) return byKeycloakId;

  const email = payload.email;
  const account = payload.preferred_username || payload.sub;
  const name = payload.name || account;

  // 2. Link by email if a pre-existing Ordix user matches (e.g. created by admin before they registered).
  if (email) {
    const byEmail = await userRepository.findOne({
      where: { email, deleted_at: IsNull() },
    });
    if (byEmail) {
      if (!byEmail.keycloak_id) {
        byEmail.keycloak_id = payload.sub;
        return await userRepository.save(byEmail);
      }
      // Email matches but already linked to a different keycloak_id — refuse silently.
      // Returning null forces requireOrdixUser to reject the request.
      console.warn(
        `Keycloak ${payload.sub} email collision with existing ordix user linked to ${byEmail.keycloak_id}`,
      );
      return null;
    }
  }

  // 3. Auto-provision a fresh Ordix user.
  if (!email) {
    console.warn(`Cannot auto-provision: Keycloak token for ${payload.sub} has no email claim`);
    return null;
  }

  const newUser = userRepository.create({
    keycloak_id: payload.sub,
    email,
    account,
    name,
    password: '',
  });

  try {
    return await userRepository.save(newUser);
  } catch (err: any) {
    // Likely a unique-constraint race (account already taken by another user).
    console.error(`Failed to auto-provision ordix user for keycloak ${payload.sub}:`, err.message);
    return null;
  }
}
