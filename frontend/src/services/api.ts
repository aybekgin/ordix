import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Добавляем токен в headers если он есть
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (data: { name: string; email: string; account: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { account: string; password: string }) =>
    api.post('/auth/login', data),
  changePassword: (data: { userId: string; oldPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', data),
};

// User API
export const userAPI = {
  getAll: () => api.get('/users'),
  search: (query: string) => api.get('/users', { params: { search: query } }),
  getById: (id: string) => api.get(`/users/${id}`),
  create: (data: any) => api.post('/users', data),
  update: (id: string, data: any) => api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
};

// Project API
export const projectAPI = {
  getAll: () => api.get('/projects'),
  getById: (id: string) => api.get(`/projects/${id}`),
  getByManager: (managerId: string) => api.get(`/projects/manager/${managerId}`),
  getTree: () => api.get('/projects/tree/all'),
  getChildren: (parentId: string) => api.get(`/projects/${parentId}/children`),
  getPath: (projectId: string) => api.get(`/projects/${projectId}/path`),
  create: (data: { name: string; manager_id: string; parent_id?: string | null }) =>
    api.post('/projects', data),
  update: (id: string, data: any) => api.put(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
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
  getById: (id: string) => api.get(`/issues/${id}`),
  getByProject: (projectId: string) => api.get(`/issues/project/${projectId}`),
  getByProjectWithUpdates: (projectId: string) => api.get(`/issues/project/${projectId}/with-updates`),
  getByAssignee: (assigneeId: string) => api.get(`/issues/assignee/${assigneeId}`),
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
};

// Task Status Update API
export const taskStatusAPI = {
  create: (data: any) => api.post('/task-status', data),
  getByIssueId: (issueId: string) => api.get(`/task-status/${issueId}`),
  getTodayStatus: (issueId: string) => api.get(`/task-status/${issueId}/today`),
  update: (statusId: string, data: any) => api.put(`/task-status/${statusId}`, data),
  delete: (statusId: string) => api.delete(`/task-status/${statusId}`),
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

export default api;
