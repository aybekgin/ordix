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
