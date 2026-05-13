/**
 * Custom hook for loading and managing project data
 * Encapsulates all data fetching, transformation, and state management
 */

import { useEffect, useState } from 'react';
import { issueAPI, projectAPI, projectColumnAPI, projectMemberAPI } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import type { ProjectColumn, Issue, DailyUpdate, ProjectPermission } from '../types';

interface ProjectPathItem {
  id: string;
  name: string;
}

interface UseProjectDataReturn {
  issues: Issue[];
  projectName: string;
  projectCode: string;
  projectId: string | null;
  projectParentId: string | null;
  projectCompanyId: string | null;
  projectSprintName: string | null;
  projectSprintGoal: string | null;
  projectPath: ProjectPathItem[];
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  userPermission: ProjectPermission | null;
  loading: boolean;
  setIssues: (issues: Issue[] | ((prev: Issue[]) => Issue[])) => void;
  setProjectColumns: (columns: ProjectColumn[]) => void;
  setHiddenColumns: (columns: Set<string>) => void;
  refreshProject: (filters?: { createdFrom?: string | null; createdTo?: string | null; dueFrom?: string | null; dueTo?: string | null }) => Promise<void>;
}

const MOCK_DATA: Issue[] = [
  {
    id: '1',
    question: 'Issue',
    updates: [
      { date: '23.февр', comment: '' },
      { date: '26.февр', comment: '' },
      { date: 'today', comment: '' },
    ],
  },
];

/**
 * Transform API response data to internal Issue format
 */
const transformIssuesData = (data: any[]): Issue[] => {
  // Get today's date in DD.MM.YYYY format for comparison
  const today = new Date();
  const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;

  return data.map((issue: any) => ({
    id: issue.id,
    number: issue.number,
    question: issue.name || issue.question, // API returns 'name', fallback to 'question'
    due_date: issue.due_date,
    parent_id: issue.parent_id,
    is_in_sprint: issue.is_in_sprint,
    isInSprint: issue.is_in_sprint, // Alias for consistency
    issue_type: issue.issue_type,
    responsibles: issue.responsibles || [],
    projectLinks: issue.projectLinks || [],
    updates: issue.updates.map((update: any) => {
      // Определяем дату для отображения
      let displayDate = update.date;

      // Если дата - это ISO datetime, извлекаем дату часть (ДД.ММ.ГГГГ)
      if (update.date && update.date.includes('T')) {
        const dateObj = new Date(update.date);
        displayDate = `${String(dateObj.getDate()).padStart(2, '0')}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${dateObj.getFullYear()}`;
      }

      // Проверяем, является ли дата сегодняшней
      const isTodayDate = displayDate === todayStr;

      return {
        id: update.id,
        // Convert today's date to 'today' for easier handling
        date: isTodayDate ? 'today' : displayDate,
        comment: update.comment,
        statusType: update.statusType,
        originalComment: update.comment,
        // ISO datetime от бэкенда (дата и время создания комментария)
        createdAt: update.created_at,
        responsibles: update.responsibles || [],
        due_date: update.due_date || null,
      };
    }),
  }));
};

/**
 * Fetch and transform project path for breadcrumb
 */
const fetchProjectPath = async (
  projectId: string,
  projectName: string
): Promise<ProjectPathItem[]> => {
  try {
    const pathResponse = await projectAPI.getPath(projectId);
    // Reverse path to get from root to current project
    return (pathResponse.data || []).reverse().map((p: any) => ({
      id: p.id,
      name: p.name,
    }));
  } catch (error) {
    console.error('Failed to fetch project path');
    return [{ id: projectId, name: projectName }];
  }
};

/**
 * Load hidden columns from localStorage
 */
const loadHiddenColumns = (projectId: string): Set<string> => {
  const stored = localStorage.getItem(`hidden-columns-${projectId}`);
  return stored ? new Set(JSON.parse(stored)) : new Set();
};

/**
 * Custom hook for loading and managing project data
 * @param projectCodeParam - Project code from URL (e.g., "BEMF")
 */
export const useProjectData = (projectCodeParam: string | undefined): UseProjectDataReturn => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [projectName, setProjectName] = useState<string>('');
  const [projectCode, setProjectCode] = useState<string>('');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projectParentId, setProjectParentId] = useState<string | null>(null);
  const [projectCompanyId, setProjectCompanyId] = useState<string | null>(null);
  const [projectSprintName, setProjectSprintName] = useState<string | null>(null);
  const [projectSprintGoal, setProjectSprintGoal] = useState<string | null>(null);
  const [projectPath, setProjectPath] = useState<ProjectPathItem[]>([]);
  const [projectColumns, setProjectColumns] = useState<ProjectColumn[]>([]);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [userPermission, setUserPermission] = useState<ProjectPermission | null>(null);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        if (!projectCodeParam) {
          setLoading(false);
          return;
        }

        // Fetch project details by code
        const projectResponse = await projectAPI.getByCode(projectCodeParam);
        const id = projectResponse.data.id || '';
        const name = projectResponse.data.name || '';
        const code = projectResponse.data.code || '';
        const parentId = projectResponse.data.parent_id || null;
        const companyId = projectResponse.data.company_id || null;
        const sprintName = projectResponse.data.sprint_name || null;
        const sprintGoal = projectResponse.data.sprint_goal || null;

        setProjectId(id);
        setProjectName(name);
        setProjectCode(code);
        setProjectParentId(parentId);
        setProjectCompanyId(companyId);
        setProjectSprintName(sprintName);
        setProjectSprintGoal(sprintGoal);

        // Fetch and set project path
        const path = await fetchProjectPath(id, name);
        setProjectPath(path);

        // Fetch and transform issues
        const issuesResponse = await issueAPI.getByProjectWithUpdates(id);
        const transformedIssues = transformIssuesData(issuesResponse.data);
        setIssues(transformedIssues);

        // Fetch project columns
        try {
          const columnsResponse = await projectColumnAPI.getAll(id);
          setProjectColumns(columnsResponse.data);

          // Load hidden columns from localStorage
          const hidden = loadHiddenColumns(id);
          setHiddenColumns(hidden);
        } catch (error) {
          console.error('Failed to load project columns:', error);
        }

        // Fetch user's permission for this project
        if (user?.id) {
          try {
            const membersResponse = await projectMemberAPI.getMembers(id);
            const currentUserMember = membersResponse.data.find(
              (member: any) => member.user.id === user.id
            );
            if (currentUserMember) {
              setUserPermission(currentUserMember.permission as ProjectPermission);
            } else {
              setUserPermission(null);
            }
          } catch (error) {
            console.error('Failed to load user permission:', error);
            setUserPermission(null);
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error);
        // Use mock data as fallback
        setIssues(MOCK_DATA);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [projectCodeParam, user]);

  const refreshProject = async (filters?: { createdFrom?: string | null; createdTo?: string | null; dueFrom?: string | null; dueTo?: string | null }) => {
    if (!projectCodeParam || !projectId) return;

    try {
      // Refresh project metadata
      const projectResponse = await projectAPI.getByCode(projectCodeParam);
      setProjectSprintName(projectResponse.data.sprint_name || null);
      setProjectSprintGoal(projectResponse.data.sprint_goal || null);

      // Reload issues with filters
      const issuesResponse = await issueAPI.getByProjectWithUpdates(projectId, filters);
      const transformedIssues = transformIssuesData(issuesResponse.data);
      setIssues(transformedIssues);
    } catch (error) {
      console.error('Failed to refresh project:', error);
    }
  };

  return {
    issues,
    projectName,
    projectCode,
    projectId,
    projectParentId,
    projectCompanyId,
    projectSprintName,
    projectSprintGoal,
    projectPath,
    projectColumns,
    hiddenColumns,
    userPermission,
    loading,
    setIssues,
    setProjectColumns,
    setHiddenColumns,
    refreshProject,
  };
};
