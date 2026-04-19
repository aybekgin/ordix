import keycloak from './keycloak';
import { authAPI, companyAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';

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

      // Load user data from backend and populate authStore
      try {
        const userResponse = await authAPI.getMe();
        const user = userResponse.data;

        // Update user in store
        useAuthStore.setState({
          user,
          isAuthenticated: true,
          isCheckingAuth: false
        });

        // Load companies
        try {
          const companiesResponse = await companyAPI.getAll();
          const companies = companiesResponse.data;
          const currentCompanyId = companies.length > 0 ? companies[0].company.id : null;

          useAuthStore.setState({ companies, currentCompanyId });
        } catch (error) {
          console.error('Failed to fetch companies:', error);
          useAuthStore.setState({ companies: [], currentCompanyId: null });
        }
      } catch (error) {
        console.error('Failed to load user data:', error);
      }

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
