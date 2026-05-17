// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Date utilities for consistent date handling throughout the application
 * All UI dates use DD.MM.YYYY format, backend uses ISO format
 */

/**
 * Get today's date as a string in DD.MM.YYYY format
 */
export const getTodayDateString = (): string => {
  const today = new Date();
  return formatDateDMY(today);
};

/**
 * Format a Date object to DD.MM.YYYY string format
 */
export const formatDateDMY = (date: Date): string => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
};

/**
 * Parse DD.MM.YYYY string to Date object
 */
export const parseDateDMY = (dateStr: string): Date => {
  const [day, month, year] = dateStr.split('.').map(Number);
  return new Date(year, month - 1, day);
};

/**
 * Normalize columnDate to the 'today' special keyword if it matches today's date
 * Returns null if columnDate is null, 'today' if matches today, otherwise original date
 */
export const normalizeDateToUse = (
  columnDate: string | null,
  todayStr: string
): string | null => {
  if (columnDate === null) return null;
  if (columnDate === 'today' || columnDate === todayStr) return 'today';
  return columnDate;
};

/**
 * Check if a columnDate represents today
 */
export const isDateToday = (columnDate: string | null, todayStr: string): boolean => {
  return columnDate === 'today' || columnDate === todayStr;
};

/**
 * Check if a string is a valid date in DD.MM.YYYY format
 */
export const isValidDateDMY = (dateStr: string): boolean => {
  return /^\d{2}\.\d{2}\.\d{4}$/.test(dateStr);
};

/**
 * Get the latest date from a list of date strings (handles special dates like 'today', 'last')
 */
export const getLatestDate = (dates: string[], todayStr: string): Date | null => {
  const validDates = dates
    .filter(d => d !== 'last' && d !== 'today' && isValidDateDMY(d))
    .map(d => ({ dateStr: d, date: parseDateDMY(d) }))
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  return validDates.length > 0 ? validDates[0].date : null;
};

/**
 * Compare two dates in string format
 * Returns: -1 if date1 < date2, 0 if equal, 1 if date1 > date2
 */
export const compareDateStrings = (dateStr1: string, dateStr2: string): number => {
  const date1 = parseDateDMY(dateStr1);
  const date2 = parseDateDMY(dateStr2);

  if (date1.getTime() < date2.getTime()) return -1;
  if (date1.getTime() > date2.getTime()) return 1;
  return 0;
};

/**
 * Get the date string X days before/after the given date
 */
export const addDaysToDateString = (dateStr: string, days: number): string => {
  const date = parseDateDMY(dateStr);
  date.setDate(date.getDate() + days);
  return formatDateDMY(date);
};

/**
 * Format ISO datetime string to display format with time
 * Input: "2026-04-09T14:30:45Z" or "2026-04-09T14:30:45.123Z"
 * Output: "09.04.2026 14:30"
 */
export const formatISODateTimeForDisplay = (isoDateTime: string): string => {
  try {
    const date = new Date(isoDateTime);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  } catch (error) {
    return isoDateTime; // Return original if parsing fails
  }
};

/**
 * Format date for display - handles both DD.MM.YYYY and ISO datetime formats
 * If ISO datetime provided, shows date with time
 * If DD.MM.YYYY provided, shows just the date
 */
export const formatDateForDisplay = (dateStr: string | undefined): string => {
  if (!dateStr) return '';

  if (dateStr.includes('T')) {
    // ISO datetime format
    return formatISODateTimeForDisplay(dateStr);
  } else if (isValidDateDMY(dateStr)) {
    // DD.MM.YYYY format
    return dateStr;
  }

  return dateStr;
};
