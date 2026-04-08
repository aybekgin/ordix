/**
 * Custom hook for loading and managing project data
 * Encapsulates all data fetching, transformation, and state management
 */

import { useEffect, useState } from 'react';
import { issueAPI, projectAPI, projectColumnAPI } from '../services/api';
import type { ProjectColumn, Issue, DailyUpdate } from '../types';

interface ProjectPathItem {
  id: string;
  name: string;
}

interface UseProjectDataReturn {
  issues: Issue[];
  projectName: string;
  projectCode: string;
  projectPath: ProjectPathItem[];
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  loading: boolean;
  setIssues: (issues: Issue[]) => void;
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
  return data.map((issue: any) => ({
    id: issue.id,
    number: issue.number,
    question: issue.question,
    due_date: issue.due_date,
    parent_id: issue.parent_id,
    updates: issue.updates.map((update: any) => ({
      id: update.id,
      date: update.date,
      comment: update.comment,
      statusType: update.statusType,
      originalComment: update.comment,
      responsibles: update.responsibles || [],
    })),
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
  const [projectPath, setProjectPath] = useState<ProjectPathItem[]>([]);
  const [projectColumns, setProjectColumns] = useState<ProjectColumn[]>([]);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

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

        setProjectName(name);
        setProjectCode(code);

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
      } catch (error) {
        console.error('Failed to load data:', error);
        // Use mock data as fallback
        setIssues(MOCK_DATA);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [projectId]);

  return {
    issues,
    projectName,
    projectCode,
    projectPath,
    projectColumns,
    hiddenColumns,
    loading,
    setIssues,
    setProjectColumns,
    setHiddenColumns,
  };
};
