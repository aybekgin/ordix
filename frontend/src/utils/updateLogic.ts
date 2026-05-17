// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Update Logic Utilities
 * Centralized logic for finding and filtering updates across the application
 */

import { Issue, DailyUpdate } from '../types';
import { normalizeDateToUse, parseDateDMY, isValidDateDMY } from './dateUtils';

/**
 * Find an update for a specific column date
 * Handles special cases: 'today', 'last', concrete dates
 *
 * ВАЖНО: когда есть несколько обновлений на одну дату, берем ПОСЛЕДНИЙ (самый свежий)
 */
export const findUpdateByColumn = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): DailyUpdate | null => {
  if (columnDate === null) return null;

  if (columnDate === 'last') {
    return getPreviousCommentByDate(issue, todayStr);
  }

  // For 'today' or todayStr, look for LAST update with either 'today' or the actual todayStr date
  // (важно: берем последний, если есть несколько)
  // Дата может содержать время (ДД.ММ.ГГГГ HH:mm), поэтому проверяем startsWith
  if (columnDate === 'today' || columnDate === todayStr) {
    const todayUpdates = issue.updates.filter(
      (u) => u.date === 'today' || u.date.startsWith(todayStr)
    );
    return todayUpdates.length > 0 ? todayUpdates[todayUpdates.length - 1] : null;
  }

  // For other dates, find match (дата может содержать время)
  const updates = issue.updates.filter((u) => u.date === columnDate || u.date.startsWith(columnDate));
  return updates.length > 0 ? updates[updates.length - 1] : null;
};

/**
 * Get the previous (second most recent) comment
 * This is used for the "Last" column
 *
 * Logic:
 * 1. If multiple 'today' comments exist → return second-to-last
 * 2. If only 1 'today' comment → return last non-'today'
 * 3. If no 'today' comments → return last comment overall
 * 4. If no comments → return null
 */
export const getPreviousCommentByDate = (
  issue: Issue,
  todayStr: string
): DailyUpdate | null => {
  if (issue.updates.length === 0) return null;

  // Sort updates by date (newest at the end)
  const sortedUpdates = [...issue.updates].sort((a, b) => {
    const dateA = parseUpdateDate(a.date, todayStr);
    const dateB = parseUpdateDate(b.date, todayStr);
    return dateA.getTime() - dateB.getTime();
  });

  // Separate today and non-today comments
  // Сегодняшние - это 'today' или дата, начинающаяся с todayStr
  const todayComments = sortedUpdates.filter(
    (u) => u.date === 'today' || u.date.startsWith(todayStr)
  );
  const nonTodayComments = sortedUpdates.filter((u) => {
    return u.date !== 'today' && !u.date.startsWith(todayStr);
  });

  // If 2+ today comments → return second-to-last today comment
  if (todayComments.length >= 2) {
    return todayComments[todayComments.length - 2];
  }

  // If old comments exist → return last old comment
  if (nonTodayComments.length > 0) {
    return nonTodayComments[nonTodayComments.length - 1];
  }

  // No previous comments found
  return null;
};

/**
 * Parse update date string, handling special values like 'today'
 * Также обрабатывает дату с временем (ДД.ММ.ГГГГ HH:mm)
 */
export const parseUpdateDate = (dateStr: string, todayStr: string): Date => {
  if (dateStr === 'today') {
    return parseDateDMY(todayStr);
  }

  // Если дата содержит время, берем только дату часть (до пробела)
  const datePart = dateStr.split(' ')[0];

  if (!isValidDateDMY(datePart)) {
    // Fallback for invalid dates
    return new Date();
  }
  return parseDateDMY(datePart);
};

/**
 * Find the index of an update for a specific column date
 * Useful for updating or removing updates
 */
export const findUpdateIndexByColumn = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): number => {
  if (columnDate === null) return -1;

  const dateToUse = normalizeDateToUse(columnDate, todayStr);

  return issue.updates.findIndex(
    (u) => u.date === dateToUse || u.date === columnDate
  );
};

/**
 * Get all updates for a specific date (including both 'today' and todayStr)
 */
export const findAllUpdatesByDate = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): DailyUpdate[] => {
  if (columnDate === null) return [];
  const date: string = columnDate;
  const dateToUse = normalizeDateToUse(date, todayStr) ?? date;

  // Дата может содержать время, поэтому проверяем startsWith
  return issue.updates.filter((u) =>
    u.date === dateToUse ||
    u.date === date ||
    u.date.startsWith(dateToUse) ||
    u.date.startsWith(date)
  );
};

/**
 * Check if an issue has any updates
 */
export const hasUpdates = (issue: Issue): boolean => {
  return issue.updates.length > 0;
};

/**
 * Get the most recent update for an issue (regardless of date)
 */
export const getMostRecentUpdate = (issue: Issue): DailyUpdate | null => {
  if (issue.updates.length === 0) return null;

  return issue.updates[issue.updates.length - 1];
};

/**
 * Filter updates by date range
 */
export const filterUpdatesByDateRange = (
  issue: Issue,
  startDate: string,
  endDate: string,
  todayStr: string
): DailyUpdate[] => {
  const start = parseDateDMY(startDate);
  const end = parseDateDMY(endDate);

  return issue.updates.filter((u) => {
    const updateDate = parseUpdateDate(u.date, todayStr);
    return updateDate >= start && updateDate <= end;
  });
};
