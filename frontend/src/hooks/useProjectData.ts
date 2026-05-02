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
  projectParentId: string | null;
  projectCompanyId: string | null;
  projectPath: ProjectPathItem[];
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  userPermission: ProjectPermission | null;
  loading: boolean;
  setIssues: (issues: Issue[] | ((prev: Issue[]) => Issue[])) => void;
  setProjectColumns: (columns: ProjectColumn[]) => void;
  setHiddenColumns: (columns: Set<string>) => void;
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
    question: issue.question,
    due_date: issue.due_date,
    parent_id: issue.parent_id,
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
 */
export const useProjectData = (projectId: string | undefined): UseProjectDataReturn => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [projectName, setProjectName] = useState<string>('');
  const [projectCode, setProjectCode] = useState<string>('');
  const [projectParentId, setProjectParentId] = useState<string | null>(null);
  const [projectCompanyId, setProjectCompanyId] = useState<string | null>(null);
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

        if (!projectId) {
          setLoading(false);
          return;
        }

        // Fetch project details
        const projectResponse = await projectAPI.getById(projectId);
        const name = projectResponse.data.name || '';
        const code = projectResponse.data.code || '';
        const parentId = projectResponse.data.parent_id || null;
        const companyId = projectResponse.data.company_id || null;

        setProjectName(name);
        setProjectCode(code);
        setProjectParentId(parentId);
        setProjectCompanyId(companyId);

        // Fetch and set project path
        const path = await fetchProjectPath(projectId, name);
        setProjectPath(path);

        // Fetch and transform issues
        const issuesResponse = await issueAPI.getByProjectWithUpdates(projectId);
        const transformedIssues = transformIssuesData(issuesResponse.data);
        setIssues(transformedIssues);

        // Fetch project columns
        try {
          const columnsResponse = await projectColumnAPI.getAll(projectId);
          setProjectColumns(columnsResponse.data);

          // Load hidden columns from localStorage
          const hidden = loadHiddenColumns(projectId);
          setHiddenColumns(hidden);
        } catch (error) {
          console.error('Failed to load project columns:', error);
        }

        // Fetch user's permission for this project
        if (user?.id) {
          try {
            const membersResponse = await projectMemberAPI.getMembers(projectId);
            const currentUserMember = membersResponse.data.find(
              (member: any) => member.user_id === user.id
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
  }, [projectId, user]);

  return {
    issues,
    projectName,
    projectCode,
    projectParentId,
    projectCompanyId,
    projectPath,
    projectColumns,
    hiddenColumns,
    userPermission,
    loading,
    setIssues,
    setProjectColumns,
    setHiddenColumns,
  };
};
