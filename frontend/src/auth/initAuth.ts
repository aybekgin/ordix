import keycloak from './keycloak';

/**
 * Initialize Keycloak authentication
 * Sets up automatic token refresh and handles authentication flow
 *
 * @returns Promise<boolean> - true if user is authenticated
 */
export async function initAuth(): Promise<boolean> {
  try {
    const authenticated = await keycloak.init({
      onLoad: 'login-required', // Force login if not authenticated
      checkLoginIframe: false, // Disable iframe check for better performance
      pkceMethod: 'S256', // Use PKCE for security
      flow: 'standard', // Use authorization code flow with PKCE
    });

    if (authenticated) {
      console.log('✅ User authenticated:', keycloak.tokenParsed?.preferred_username);
      console.log('Token:', keycloak.token);

      // Set up automatic token refresh
      // Check every 10 seconds if token needs refresh (< 30 seconds remaining)
      setInterval(async () => {
        try {
          const refreshed = await keycloak.updateToken(30);
          if (refreshed) {
            console.log('🔄 Token refreshed');
          }
        } catch (error) {
          console.error('❌ Failed to refresh token:', error);
          // Token refresh failed - redirect to login
          await keycloak.login();
        }
      }, 10000);
    } else {
      console.log('⚠️  User not authenticated - redirecting to login');
      await keycloak.login();
    }

    return authenticated;
  } catch (error) {
    console.error('❌ Failed to initialize Keycloak:', error);
    // On error, try to login
    try {
      await keycloak.login();
    } catch (loginError) {
      console.error('❌ Failed to redirect to login:', loginError);
    }
    return false;
  }
}
