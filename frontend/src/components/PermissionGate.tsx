// SPDX-License-Identifier: AGPL-3.0-only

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

  // Project permission check is handled in components directly via userPermission prop
  // This component only handles company-level role checks

  return <>{children}</>;
}
