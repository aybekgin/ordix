import { Spin } from 'antd';
import { Navigate, useLocation } from 'react-router-dom';
import keycloak from '../auth/keycloak';
import { useAuthStore } from '../stores/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireCompany?: boolean;
}

export default function ProtectedRoute({ children, requireCompany = true }: ProtectedRouteProps) {
  const location = useLocation();
  const { companies, isCheckingAuth } = useAuthStore();

  // Auth not initialized yet — show loader.
  if (isCheckingAuth) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Loading..." />
      </div>
    );
  }

  // Not authenticated — initAuth normally forces login, but render a fallback anyway.
  if (!keycloak.authenticated) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Redirecting to login..." />
      </div>
    );
  }

  // Authenticated but has no companies → push them to onboarding.
  if (requireCompany && companies.length === 0 && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}
