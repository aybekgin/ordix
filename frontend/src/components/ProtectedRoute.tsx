import { Spin } from 'antd';
import keycloak from '../auth/keycloak';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  // Check if user is authenticated via Keycloak
  if (!keycloak.authenticated) {
    // This shouldn't happen because initAuth forces login
    // But if it does, show loading while redirecting
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Redirecting to login..." />
      </div>
    );
  }

  return children;
}
