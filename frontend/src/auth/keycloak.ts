// SPDX-License-Identifier: AGPL-3.0-only

import Keycloak from 'keycloak-js';

/**
 * Keycloak instance for authentication
 * Configured to connect to local Keycloak server with ordix realm
 */
const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL || 'http://localhost:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM || 'ordix',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'ordix-web',
});

export default keycloak;
