// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Issue Updater Utilities
 * Pure functions for updating issue state immutably
 * Eliminates duplication of setIssues logic across the application
 */

import { Issue, DailyUpdate, StatusType } from '../types';
import { findUpdateIndexByColumn } from './updateLogic';
import { normalizeDateToUse } from './dateUtils';

/**
 * Update the question/title of an issue
 */
export const updateIssueQuestion = (
  issues: Issue[],
  issueId: string,
  newQuestion: string
): Issue[] => {
  return issues.map((issue) =>
    issue.id === issueId ? { ...issue, question: newQuestion } : issue
  );
};

/**
 * Add a new update to an issue, or replace existing one for the same date
 * If update with same date exists, it gets replaced (or merged if updateId is provided)
 */
export const updateIssueUpdateByDate = (
  issues: Issue[],
  issueId: string,
  columnDate: string | null,
  updateData: Partial<DailyUpdate>,
  todayStr: string
): Issue[] => {
  if (columnDate === null) return issues;

  const dateToUse = normalizeDateToUse(columnDate, todayStr);

  return issues.map((issue) => {
    if (issue.id !== issueId) return issue;

    // Find existing update with this date
    const existingIndex = issue.updates.findIndex(
      (u) => u.date === dateToUse || u.date === columnDate
    );

    if (existingIndex >= 0) {
      // Update existing
      const updatedUpdates = [...issue.updates];
      updatedUpdates[existingIndex] = {
        ...updatedUpdates[existingIndex],
        ...updateData,
        date: dateToUse || updatedUpdates[existingIndex].date,
      };
      return { ...issue, updates: updatedUpdates };
    } else {
      // Add new update
      const newUpdate: DailyUpdate = {
        date: dateToUse || columnDate,
        comment: '',
        ...updateData,
      };
      return { ...issue, updates: [...issue.updates, newUpdate] };
    }
  });
};

/**
 * Update an existing update by its ID
 */
export const updateIssueUpdateById = (
  issues: Issue[],
  issueId: string,
  updateId: string | undefined,
  updateData: Partial<DailyUpdate>
): Issue[] => {
  if (!updateId) return issues;

  return issues.map((issue) => {
    if (issue.id !== issueId) return issue;

    return {
      ...issue,
      updates: issue.updates.map((u) =>
        u.id === updateId ? { ...u, ...updateData } : u
      ),
    };
  });
};

/**
 * Remove an update from an issue
 */
export const removeIssueUpdate = (
  issues: Issue[],
  issueId: string,
  updateToRemove: DailyUpdate
): Issue[] => {
  return issues.map((issue) =>
    issue.id === issueId
      ? { ...issue, updates: issue.updates.filter((u) => u !== updateToRemove) }
      : issue
  );
};

/**
 * Remove an update by ID
 */
export const removeIssueUpdateById = (
  issues: Issue[],
  issueId: string,
  updateId: string
): Issue[] => {
  return issues.map((issue) =>
    issue.id === issueId
      ? { ...issue, updates: issue.updates.filter((u) => u.id !== updateId) }
      : issue
  );
};

/**
 * Set responsibles for an update
 */
export const setUpdateResponsibles = (
  issues: Issue[],
  issueId: string,
  updateId: string | undefined,
  responsibles: { id: string; name: string; account: string }[]
): Issue[] => {
  return updateIssueUpdateById(issues, issueId, updateId, { responsibles });
};

/**
 * Add a responsible to an update
 */
export const addUpdateResponsible = (
  issues: Issue[],
  issueId: string,
  updateId: string | undefined,
  responsible: { id: string; name: string; account: string }
): Issue[] => {
  if (!updateId) return issues;

  return issues.map((issue) => {
    if (issue.id !== issueId) return issue;

    return {
      ...issue,
      updates: issue.updates.map((u) => {
        if (u.id !== updateId) return u;

        const currentResponsibles = u.responsibles || [];
        // Avoid duplicates
        if (currentResponsibles.some((r) => r.id === responsible.id)) {
          return u;
        }

        return {
          ...u,
          responsibles: [...currentResponsibles, responsible],
        };
      }),
    };
  });
};

/**
 * Remove a responsible from an update
 */
export const removeUpdateResponsible = (
  issues: Issue[],
  issueId: string,
  updateId: string | undefined,
  responsibleId: string
): Issue[] => {
  if (!updateId) return issues;

  return issues.map((issue) => {
    if (issue.id !== issueId) return issue;

    return {
      ...issue,
      updates: issue.updates.map((u) => {
        if (u.id !== updateId) return u;

        return {
          ...u,
          responsibles: (u.responsibles || []).filter((r) => r.id !== responsibleId),
        };
      }),
    };
  });
};

/**
 * Update the status type of an update
 */
export const updateIssueUpdateStatus = (
  issues: Issue[],
  issueId: string,
  updateId: string | undefined,
  statusType: StatusType | null
): Issue[] => {
  return updateIssueUpdateById(issues, issueId, updateId, { statusType });
};

/**
 * Add or update issue metadata
 */
export const updateIssueMeta = (
  issues: Issue[],
  issueId: string,
  metadata: Partial<Pick<Issue, 'due_date' | 'parent_id' | 'number'>>
): Issue[] => {
  return issues.map((issue) =>
    issue.id === issueId ? { ...issue, ...metadata } : issue
  );
};

/**
 * Mark an issue as new (recently created)
 */
export const markIssueAsNew = (issues: Issue[], issueId: string): Issue[] => {
  return issues.map((issue) =>
    issue.id === issueId ? { ...issue, isNew: true } : issue
  );
};

/**
 * Unmark issue as new
 */
export const unmarkIssueAsNew = (issues: Issue[], issueId: string): Issue[] => {
  return issues.map((issue) =>
    issue.id === issueId ? { ...issue, isNew: false } : issue
  );
};

/**
 * Remove an issue entirely
 */
export const removeIssue = (issues: Issue[], issueId: string): Issue[] => {
  return issues.filter((issue) => issue.id !== issueId);
};

/**
 * Reorder issues (for drag and drop)
 */
export const reorderIssues = (
  issues: Issue[],
  sourceIndex: number,
  destinationIndex: number
): Issue[] => {
  const result = [...issues];
  const [removed] = result.splice(sourceIndex, 1);
  result.splice(destinationIndex, 0, removed);
  return result;
};

/**
 * Replace entire issues list with new one
 * (useful for syncing with server updates)
 */
export const replaceIssues = (newIssues: Issue[]): Issue[] => {
  return [...newIssues];
};

/**
 * Add multiple new issues at once
 */
export const addIssues = (issues: Issue[], newIssues: Issue[]): Issue[] => {
  return [...issues, ...newIssues];
};

/**
 * Add a single issue
 */
export const addIssue = (issues: Issue[], newIssue: Issue): Issue[] => {
  return [...issues, newIssue];
};
