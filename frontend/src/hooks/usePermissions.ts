import { useMemo } from 'react';
import { useAuthStore } from '../stores/authStore';
import type { CompanyRole, ProjectPermission } from '../types';

interface UsePermissionsOptions {
  companyId?: string;
  projectId?: string;
}

/**
 * Hook to check user permissions
 *
 * Usage:
 * const { hasCompanyRole, hasProjectPermission, canEditCompany, canCreateProject } = usePermissions({ companyId });
 *
 * if (canEditCompany) {
 *   // Show edit button
 * }
 */
export function usePermissions(options: UsePermissionsOptions = {}) {
  const user = useAuthStore((state) => state.user);
  const companies = useAuthStore((state) => state.companies);
  const currentCompanyId = useAuthStore((state) => state.currentCompanyId);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const { companyId = currentCompanyId, projectId } = options;

  const currentCompany = useMemo(() => {
    if (!companyId) return null;
    return companies.find((c) => c.company.id === companyId);
  }, [companyId, companies]);

  const hasCompanyRole = (requiredRole: CompanyRole | CompanyRole[]): boolean => {
    if (!isAuthenticated || !currentCompany) return false;

    const userRole = currentCompany.role as CompanyRole;
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];

    return roles.includes(userRole);
  };

  const hasProjectPermission = (
    requiredPermission: ProjectPermission | ProjectPermission[]
  ): boolean => {
    if (!isAuthenticated) return false;

    // TODO: Check actual project permission from backend
    // For now, return true if user is authenticated
    return true;
  };

  // Helper methods for common checks
  const canEditCompany = hasCompanyRole([CompanyRole.OWNER, CompanyRole.ADMIN]);
  const canManageCompanyMembers = hasCompanyRole([CompanyRole.OWNER, CompanyRole.ADMIN]);
  const canCreateProject = hasCompanyRole([
    CompanyRole.OWNER,
    CompanyRole.ADMIN,
    CompanyRole.MEMBER,
  ]);
  const canViewProjects = isAuthenticated; // All authenticated users can view projects in their companies

  const isCompanyOwner = hasCompanyRole(CompanyRole.OWNER);
  const isCompanyAdmin = hasCompanyRole([CompanyRole.OWNER, CompanyRole.ADMIN]);

  return {
    hasCompanyRole,
    hasProjectPermission,
    canEditCompany,
    canManageCompanyMembers,
    canCreateProject,
    canViewProjects,
    isCompanyOwner,
    isCompanyAdmin,
    currentCompany,
    user,
    isAuthenticated,
  };
}
