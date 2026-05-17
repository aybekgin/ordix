// SPDX-License-Identifier: AGPL-3.0-only

import axios from 'axios';
import type { LoginResponse, RegisterResponse, AuthTokens } from '../types';
import keycloak from '../auth/keycloak';
import { notification } from 'antd';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - добавляем Keycloak access token
api.interceptors.request.use(async (config) => {
  // Try to get Keycloak token first (new auth)
  if (keycloak.token) {
    // Update token if it's about to expire (< 30 seconds)
    try {
      await keycloak.updateToken(30);
    } catch (error) {
      console.error('Failed to refresh Keycloak token:', error);
    }
    config.headers.Authorization = `Bearer ${keycloak.token}`;
  } else {
    // Fallback to legacy auth (localStorage)
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
  }
  return config;
});

// Response interceptor - обновление токена при 401
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 403 Forbidden - Access Denied
    if (error.response?.status === 403) {
      // Enhance error message for better UX
      const errorMessage = error.response?.data?.error || 'Access denied. You don\'t have permission to perform this action.';
      error.message = errorMessage;

      // Show notification instead of redirect
      notification.error({
        message: 'Доступ запрещен',
        description: errorMessage,
        duration: 4,
      });

      return Promise.reject(error);
    }

    // Handle 401 Unauthorized - Try to refresh token
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');

      if (!refreshToken) {
        // No refresh token - logout
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        const response = await axios.post(`${API_URL}/auth/refresh`, {
          refreshToken,
        });

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;

        localStorage.setItem('accessToken', newAccessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        processQueue(null, newAccessToken);

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Refresh failed - logout
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Enhance error messages for other errors
    if (error.response?.data?.error) {
      error.message = error.response.data.error;
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: { name: string; email: string; account: string; password: string }) =>
    api.post<RegisterResponse>('/auth/register', data),
  login: (data: { account: string; password: string }) =>
    api.post<LoginResponse>('/auth/login', data),
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),
  refresh: (refreshToken: string) =>
    api.post<AuthTokens>('/auth/refresh', { refreshToken }),
  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', data),
  getMe: () => api.get('/auth/me'),
};

// User API
export const userAPI = {
  getAll: () => api.get('/users'),
  search: (query: string) => api.get('/users', { params: { search: query } }),
  getById: (id: string) => api.get(`/users/${id}`),
  create: (data: any) => api.post('/users', data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  deleteMe: () => api.delete('/users/me'), // Self-deletion only
  delete: (id: string) => api.delete(`/admin/users/${id}`),
  // Company memberships
  getCompanyMemberships: (userId: string) => api.get(`/users/${userId}/companies`),
  updateCompanyMemberships: (userId: string, memberships: Array<{ companyId: string; role: string }>) =>
    api.put(`/users/${userId}/companies`, { memberships }),
  // Project memberships
  getProjectMemberships: (userId: string) => api.get(`/users/${userId}/projects`),
  updateProjectMemberships: (userId: string, memberships: Array<{ projectId: string; permission: string }>) =>
    api.put(`/users/${userId}/projects`, { memberships }),
};

// Project API
export const projectAPI = {
  getAll: () => api.get('/projects'),
  getById: (id: string) => api.get(`/projects/${id}`),
  getByCode: (code: string) => api.get(`/projects/by-code/${code}`),
  getByManager: (managerId: string) => api.get(`/projects/manager/${managerId}`),
  getTree: (companyIds?: string[]) => {
    const params = companyIds && companyIds.length > 0
      ? { companyIds: companyIds.join(',') }
      : {};
    return api.get('/projects/tree/all', { params });
  },
  getChildren: (parentId: string) => api.get(`/projects/${parentId}/children`),
  getPath: (projectId: string) => api.get(`/projects/${projectId}/path`),
  create: (data: { name: string; code?: string; description?: string | null; parent_id?: string | null; company_id?: string }) =>
    api.post('/projects', data),
  update: (id: string, data: any) => api.put(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  releaseSprint: (id: string) => api.post(`/projects/${id}/release-sprint`),
};

// Task API
export const taskAPI = {
  getAll: () => api.get('/tasks'),
  getById: (id: string) => api.get(`/tasks/${id}`),
  getByProject: (projectId: string) => api.get(`/tasks/project/${projectId}`),
  getByAssignee: (assigneeId: string) => api.get(`/tasks/assignee/${assigneeId}`),
  create: (data: any) => api.post('/tasks', data),
  update: (id: string, data: any) => api.put(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

// Issue API
export const issueAPI = {
  getAll: () => api.get('/issues'),
  getById: (id: string, projectId?: string) =>
    api.get(`/issues/${id}`, projectId ? { params: { projectId } } : {}),
  getByProject: (projectId: string) => api.get(`/issues/project/${projectId}`),
  getByProjectWithUpdates: (projectId: string, filters?: { createdFrom?: string | null; createdTo?: string | null; dueFrom?: string | null; dueTo?: string | null }) => {
    const params = new URLSearchParams();
    if (filters?.createdFrom) params.append('createdFrom', filters.createdFrom);
    if (filters?.createdTo) params.append('createdTo', filters.createdTo);
    if (filters?.dueFrom) params.append('dueFrom', filters.dueFrom);
    if (filters?.dueTo) params.append('dueTo', filters.dueTo);
    const queryString = params.toString();
    return api.get(`/issues/project/${projectId}/with-updates${queryString ? `?${queryString}` : ''}`);
  },
  getRootByProject: (projectId: string) => api.get(`/issues/project/${projectId}/root`),
  getChildren: (parentId: string) => api.get(`/issues/${parentId}/children`),
  getWithHierarchy: (id: string) => api.get(`/issues/${id}/hierarchy`),
  create: (data: any) => api.post('/issues', data),
  update: (id: string, data: any) => api.put(`/issues/${id}`, data),
  delete: (id: string) => api.delete(`/issues/${id}`),
  updateOrder: (projectId: string, issueId: string, newPositionOrInsertBeforeId: number | string) => {
    // Если передан string - это insert_before_id, если number - это new_position
    const body = typeof newPositionOrInsertBeforeId === 'string'
      ? { insert_before_id: newPositionOrInsertBeforeId }
      : { new_position: newPositionOrInsertBeforeId };
    return api.patch(`/issues/${projectId}/${issueId}/order`, body);
  },
  // Ответственные за issue (не за комментарии)
  addIssueResponsible: (issueId: string, userId: string) =>
    api.post(`/issues/${issueId}/responsibles`, { user_id: userId }),
  getIssueResponsibles: (issueId: string) => api.get(`/issues/${issueId}/responsibles`),
  removeIssueResponsible: (issueId: string, userId: string) =>
    api.delete(`/issues/${issueId}/responsibles/${userId}`),
  // DEPRECATED: старые методы для обратной совместимости
  addResponsible: (issueId: string, userId: string) =>
    api.post(`/issues/${issueId}/responsibles`, { user_id: userId }),
  getResponsibles: (issueId: string) => api.get(`/issues/${issueId}/responsibles`),
  removeResponsible: (issueId: string, userId: string) =>
    api.delete(`/issues/${issueId}/responsibles/${userId}`),
  // Escalate issue to parent project
  escalate: (issueId: string, parentProjectData?: { name: string; code?: string; description?: string }) =>
    api.post(`/issues/${issueId}/escalate`, parentProjectData ? { parent_project_data: parentProjectData } : {}),
  // Delegate issue to child project
  delegate: (issueId: string, childProjectId?: string, childProjectData?: { name: string; code?: string; description?: string }) =>
    api.post(`/issues/${issueId}/delegate`, {
      child_project_id: childProjectId,
      child_project_data: childProjectData,
    }),
  // Share issue with another project
  share: (issueId: string, targetProjectId?: string, targetProjectCode?: string) =>
    api.post(`/issues/${issueId}/share`, {
      target_project_id: targetProjectId,
      target_project_code: targetProjectCode,
    }),
  // Remove issue-project link
  removeProjectLink: (issueId: string, projectId: string) =>
    api.delete(`/issues/${issueId}/projects/${projectId}`),
  // Toggle sprint status
  toggleSprint: (id: string, isInSprint: boolean) =>
    api.put(`/issues/${id}`, { is_in_sprint: isInSprint }),
  // Mark issue as bug (toggle)
  markAsBug: (issueId: string) => api.post(`/issues/${issueId}/mark-as-bug`),
  // Mark issue as routine (toggle)
  markAsRoutine: (issueId: string) => api.post(`/issues/${issueId}/mark-as-routine`),
  // Mark issue as regular (remove bug/routine)
  markAsRegular: (issueId: string) => api.post(`/issues/${issueId}/mark-as-regular`),
};

// Issue Update API
export const issueUpdateAPI = {
  create: (data: any) => api.post('/updates', data),
  getByIssueId: (issueId: string) => api.get(`/updates/${issueId}`),
  getTodayUpdate: (issueId: string) => api.get(`/updates/${issueId}/today`),
  update: (updateId: string, data: any) => api.put(`/updates/${updateId}`, data),
  delete: (updateId: string) => api.delete(`/updates/${updateId}`),
};

// Project Column API
export const projectColumnAPI = {
  getAll: (projectId: string) => api.get(`/projects/${projectId}/columns`),
  create: (projectId: string, data: { date: string }) =>
    api.post(`/projects/${projectId}/columns`, data),
  toggleVisibility: (projectId: string, columnId: string, isVisible: boolean) =>
    api.patch(`/projects/${projectId}/columns/${columnId}`, { is_visible: isVisible }),
  delete: (projectId: string, columnId: string) =>
    api.delete(`/projects/${projectId}/columns/${columnId}`),
};

// Admin API
export const adminAPI = {
  resetUserPassword: (userId: string, newPassword: string) =>
    api.post(`/admin/users/${userId}/reset-password`, { newPassword }),
  canManageUser: (userId: string) =>
    api.get<{ canManage: boolean; reason: string }>(`/admin/users/${userId}/can-manage`),
};

// Company API
export const companyAPI = {
  getAll: () => api.get('/companies'),
  getById: (id: string) => api.get(`/companies/${id}`),
  create: (data: { name: string; slug: string }) => api.post('/companies', data),
  update: (id: string, data: { name?: string; slug?: string }) => api.put(`/companies/${id}`, data),
  delete: (id: string) => api.delete(`/companies/${id}`),
  // Members
  getMembers: (companyId: string) => api.get(`/companies/${companyId}/members`),
  addMember: (companyId: string, data: { userId: string; role: string }) =>
    api.post(`/companies/${companyId}/members`, data),
  updateMemberRole: (companyId: string, userId: string, role: string) =>
    api.put(`/companies/${companyId}/members/${userId}`, { role }),
  removeMember: (companyId: string, userId: string) =>
    api.delete(`/companies/${companyId}/members/${userId}`),
};

// Project Members API
export const projectMemberAPI = {
  getMembers: (projectId: string) => api.get(`/projects/${projectId}/members`),
  addMember: (projectId: string, data: { userId: string; permission: string }) =>
    api.post(`/projects/${projectId}/members`, data),
  updatePermission: (projectId: string, userId: string, permission: string) =>
    api.put(`/projects/${projectId}/members/${userId}`, { permission }),
  removeMember: (projectId: string, userId: string) =>
    api.delete(`/projects/${projectId}/members/${userId}`),
};

// Sprint Release API
export const sprintAPI = {
  getByProject: (projectId: string) => api.get(`/sprint-releases/project/${projectId}`),
  getById: (id: string) => api.get(`/sprint-releases/${id}`),
  getIssues: (id: string) => api.get(`/sprint-releases/${id}/issues`),
  cancelRelease: (id: string) => api.delete(`/sprint-releases/${id}`),
};

// Reports API (statistics dashboard)
export const reportAPI = {
  daily: (projectId: string, date: string) =>
    api.get(`/reports/projects/${projectId}/daily`, {
      params: { date },
    }),
  sprint: (projectId: string) =>
    api.get(`/reports/projects/${projectId}/sprint`),
};

// Aliases for backward compatibility and convenience
export const users = userAPI;
export const projects = projectAPI;
export const tasks = taskAPI;
export const issues = issueAPI;
export const companies = companyAPI;

export default api;
