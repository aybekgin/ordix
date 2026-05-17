// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Custom hook for column management and display logic
 * Handles column visibility, sizing, and data retrieval
 */

import { Dispatch, SetStateAction } from 'react';
import type { Issue, DailyUpdate, StatusType } from '../types';

interface UseColumnManagementReturn {
  handleToggleColumnVisibility: (columnId: string, isVisible: boolean) => void;
  getColumnWidth: (date: string | null) => number | undefined;
  getLastCommentStatus: (issue: Issue) => StatusType | null | undefined;
  getLastComment: (issue: Issue) => DailyUpdate | null;
}

/**
 * Default column widths mapping
 */
const COLUMN_WIDTHS: Record<string, number> = {
  'code': 120,
  'null': 300, // Question column
  'deadline': 120,
  'today': 250,
  'last': 250,
};

/**
 * Custom hook for managing columns
 */
export const useColumnManagement = (
  projectId: string | undefined,
  hiddenColumns: Set<string>,
  setHiddenColumns: Dispatch<SetStateAction<Set<string>>>,
  todayStr: string
): UseColumnManagementReturn => {
  /**
   * Toggle column visibility and save to localStorage
   */
  const handleToggleColumnVisibility = (columnId: string, isVisible: boolean): void => {
    const newHidden = new Set(hiddenColumns);
    if (isVisible) {
      newHidden.delete(columnId);
    } else {
      newHidden.add(columnId);
    }
    setHiddenColumns(newHidden);

    // Save to localStorage
    if (projectId) {
      localStorage.setItem(`hidden-columns-${projectId}`, JSON.stringify(Array.from(newHidden)));
    }
  };

  /**
   * Get column width based on column date
   * Returns undefined for 'last', 'today', and 'snapshot' to allow flex: 1 expansion
   */
  const getColumnWidth = (date: string | null): number | undefined => {
    if (date === null) return COLUMN_WIDTHS['null'];
    if (date === 'deadline') return COLUMN_WIDTHS['deadline'];
    if (date === 'today') return undefined; // Allow flex expansion
    if (date === 'last') return undefined;  // Allow flex expansion
    if (date === 'snapshot') return undefined; // Allow flex expansion (sprint release)
    // For specific dates, use fixed width
    return 150;
  };

  /**
   * Get status type of the last (most recent) comment
   */
  const getLastCommentStatus = (issue: Issue): StatusType | null | undefined => {
    if (issue.updates.length === 0) return undefined;

    // Find the most recent update
    let latestUpdate: DailyUpdate | undefined;
    let latestDate = new Date(0);

    for (const update of issue.updates) {
      const updateDate = new Date(update.date === 'today' ? todayStr : update.date);
      if (updateDate > latestDate) {
        latestDate = updateDate;
        latestUpdate = update;
      }
    }

    return latestUpdate?.statusType;
  };

  /**
   * Get the last (most recent) comment excluding today's comments
   */
  const getLastComment = (issue: Issue): DailyUpdate | null => {
    if (issue.updates.length === 0) return null;

    // Find all comments except today's
    const nonTodayUpdates = issue.updates.filter((u) => u.date !== 'today' && u.date !== todayStr);

    if (nonTodayUpdates.length === 0) return null;

    // Find the most recent one
    let latestUpdate = nonTodayUpdates[0];
    let latestDate = new Date(latestUpdate.date);

    for (let i = 1; i < nonTodayUpdates.length; i++) {
      const updateDate = new Date(nonTodayUpdates[i].date);
      if (updateDate > latestDate) {
        latestDate = updateDate;
        latestUpdate = nonTodayUpdates[i];
      }
    }

    return latestUpdate;
  };

  return {
    handleToggleColumnVisibility,
    getColumnWidth,
    getLastCommentStatus,
    getLastComment,
  };
};
