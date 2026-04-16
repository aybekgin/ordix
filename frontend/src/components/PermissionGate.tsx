import { ReactNode } from 'react';
import { useAuthStore } from '../stores/authStore';
import type { CompanyRole, ProjectPermission } from '../types';

interface PermissionGateProps {
  children: ReactNode;
  companyRole?: CompanyRole | CompanyRole[];
  projectPermission?: ProjectPermission | ProjectPermission[];
  fallback?: ReactNode;
}

/**
 * PermissionGate component - conditionally renders children based on user permissions
 *
 * Usage:
 * <PermissionGate companyRole={CompanyRole.ADMIN}>
 *   <Button>Only admins see this</Button>
 * </PermissionGate>
 *
 * <PermissionGate companyRole={[CompanyRole.OWNER, CompanyRole.ADMIN]}>
 *   <Button>Owners and admins see this</Button>
 * </PermissionGate>
 */
export default function PermissionGate({
  children,
  companyRole,
  projectPermission,
  fallback = null,
}: PermissionGateProps) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const companies = useAuthStore((state) => state.companies);
  const currentCompanyId = useAuthStore((state) => state.currentCompanyId);

  // If not authenticated, don't render
  if (!isAuthenticated || !user) {
    return <>{fallback}</>;
  }

  // Check company role permission
  if (companyRole) {
    const currentCompany = companies.find((c) => c.company.id === currentCompanyId);

    if (!currentCompany) {
      return <>{fallback}</>;
    }

    const requiredRoles = Array.isArray(companyRole) ? companyRole : [companyRole];
    const userRole = currentCompany.role as CompanyRole;

    if (!requiredRoles.includes(userRole)) {
      return <>{fallback}</>;
    }
  }

  // TODO: Project permission check would require project context
  // For now, we only check company roles
  // To implement project permissions, you would need to:
  // 1. Pass projectId as prop
  // 2. Fetch project member info
  // 3. Check user's permission in that project

  if (projectPermission) {
    // Placeholder - need to implement project member fetching
    console.warn('Project permission checking not yet implemented');
  }

  return <>{children}</>;
}
