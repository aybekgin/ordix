import { describe, it, expect } from 'vitest';
import {
  getTodayDateString,
  formatDateDMY,
  parseDateDMY,
  normalizeDateToUse,
  isDateToday,
  isValidDateDMY,
  getLatestDate,
  compareDateStrings,
} from '../dateUtils';

describe('dateUtils', () => {
  describe('getTodayDateString', () => {
    it('should return today date in DD.MM.YYYY format', () => {
      const result = getTodayDateString();
      expect(result).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);

      // Проверяем что дата сегодня
      const today = new Date();
      const expectedDay = String(today.getDate()).padStart(2, '0');
      const expectedMonth = String(today.getMonth() + 1).padStart(2, '0');
      const expectedYear = today.getFullYear();
      const expected = `${expectedDay}.${expectedMonth}.${expectedYear}`;

      expect(result).toBe(expected);
    });
  });

  describe('formatDateDMY', () => {
    it('should format Date object to DD.MM.YYYY string', () => {
      const date = new Date('2024-01-15');
      const result = formatDateDMY(date);
      expect(result).toBe('15.01.2024');
    });

    it('should pad single digit day and month', () => {
      const date = new Date('2024-03-05');
      const result = formatDateDMY(date);
      expect(result).toBe('05.03.2024');
    });

    it('should handle edge dates', () => {
      const date = new Date('2024-12-31');
      const result = formatDateDMY(date);
      expect(result).toBe('31.12.2024');
    });
  });

  describe('parseDateDMY', () => {
    it('should parse DD.MM.YYYY string to Date object', () => {
      const result = parseDateDMY('15.01.2024');
      expect(result).toBeInstanceOf(Date);
      expect(result.getDate()).toBe(15);
      expect(result.getMonth()).toBe(0); // January
      expect(result.getFullYear()).toBe(2024);
    });

    it('should handle single digit day and month', () => {
      const result = parseDateDMY('05.03.2024');
      expect(result.getDate()).toBe(5);
      expect(result.getMonth()).toBe(2); // March
    });

    it('should return Invalid Date for invalid input', () => {
      const result = parseDateDMY('invalid');
      expect(isNaN(result.getTime())).toBe(true);
    });

    it('should return Invalid Date for wrong format', () => {
      const result = parseDateDMY('2024-01-15');
      expect(isNaN(result.getTime())).toBe(true);
    });
  });

  describe('normalizeDateToUse', () => {
    it('should return "today" for "today" string', () => {
      const todayStr = getTodayDateString();
      const result = normalizeDateToUse('today', todayStr);
      expect(result).toBe('today');
    });

    it('should return "today" when column date equals today string', () => {
      const todayStr = '06.04.2026';
      const result = normalizeDateToUse(todayStr, todayStr);
      expect(result).toBe('today');
    });

    it('should return date string for valid DD.MM.YYYY', () => {
      const todayStr = '06.04.2026';
      const result = normalizeDateToUse('15.01.2024', todayStr);
      expect(result).toBe('15.01.2024');
    });

    it('should return original string for unknown values', () => {
      const todayStr = '06.04.2026';
      const result = normalizeDateToUse('custom', todayStr);
      expect(result).toBe('custom');
    });

    it('should return null when input is null', () => {
      const todayStr = '06.04.2026';
      const result = normalizeDateToUse(null, todayStr);
      expect(result).toBeNull();
    });
  });

  describe('isDateToday', () => {
    it('should return true for "today"', () => {
      expect(isDateToday('today')).toBe(true);
    });

    it('should return false for other dates', () => {
      expect(isDateToday('15.01.2024')).toBe(false);
      expect(isDateToday('last')).toBe(false);
      expect(isDateToday('custom')).toBe(false);
    });
  });

  describe('isValidDateDMY', () => {
    it('should return true for valid DD.MM.YYYY format', () => {
      expect(isValidDateDMY('15.01.2024')).toBe(true);
      expect(isValidDateDMY('01.01.2000')).toBe(true);
      expect(isValidDateDMY('31.12.2024')).toBe(true);
    });

    it('should return false for non-DD.MM.YYYY format', () => {
      expect(isValidDateDMY('2024-01-15')).toBe(false);
      expect(isValidDateDMY('invalid')).toBe(false);
    });

    it('should return false for empty string', () => {
      expect(isValidDateDMY('')).toBe(false);
    });

    it('should return false for non-numeric parts', () => {
      expect(isValidDateDMY('AA.BB.CCCC')).toBe(false);
    });

    it('should validate numeric DD.MM.YYYY regardless of day/month range', () => {
      // Function only checks format, not actual date validity
      expect(isValidDateDMY('32.01.2024')).toBe(true);
      expect(isValidDateDMY('00.01.2024')).toBe(true);
      expect(isValidDateDMY('15.13.2024')).toBe(true);
    });
  });

  describe('getLatestDate', () => {
    it('should return the latest date as Date object', () => {
      const dates = ['15.01.2024', '20.01.2024', '10.01.2024'];
      const todayStr = '25.01.2024';
      const result = getLatestDate(dates, todayStr);
      expect(result).toBeInstanceOf(Date);
      expect(result?.getDate()).toBe(20);
      expect(result?.getMonth()).toBe(0); // January
      expect(result?.getFullYear()).toBe(2024);
    });

    it('should return the only date as Date object if array has one element', () => {
      const dates = ['15.01.2024'];
      const todayStr = '25.01.2024';
      const result = getLatestDate(dates, todayStr);
      expect(result).toBeInstanceOf(Date);
      expect(result?.getDate()).toBe(15);
    });

    it('should return null for empty array', () => {
      const dates: string[] = [];
      const todayStr = '25.01.2024';
      const result = getLatestDate(dates, todayStr);
      expect(result).toBeNull();
    });

    it('should handle mixed valid dates', () => {
      const dates = ['01.01.2024', '31.12.2023', '15.06.2024'];
      const todayStr = '25.01.2024';
      const result = getLatestDate(dates, todayStr);
      expect(result).toBeInstanceOf(Date);
      expect(result?.getDate()).toBe(15);
      expect(result?.getMonth()).toBe(5); // June
      expect(result?.getFullYear()).toBe(2024);
    });

    it('should ignore special dates like "today" and "last"', () => {
      const dates = ['today', 'last', '15.01.2024', '20.01.2024'];
      const todayStr = '25.01.2024';
      const result = getLatestDate(dates, todayStr);
      expect(result).toBeInstanceOf(Date);
      expect(result?.getDate()).toBe(20);
    });
  });

  describe('compareDateStrings', () => {
    it('should return -1 if first date is earlier', () => {
      const result = compareDateStrings('10.01.2024', '20.01.2024');
      expect(result).toBe(-1);
    });

    it('should return 1 if first date is later', () => {
      const result = compareDateStrings('20.01.2024', '10.01.2024');
      expect(result).toBe(1);
    });

    it('should return 0 if dates are equal', () => {
      const result = compareDateStrings('15.01.2024', '15.01.2024');
      expect(result).toBe(0);
    });

    it('should work with different years', () => {
      const result1 = compareDateStrings('31.12.2023', '01.01.2024');
      expect(result1).toBe(-1);

      const result2 = compareDateStrings('01.01.2025', '01.01.2024');
      expect(result2).toBe(1);
    });

    it('should work with different months', () => {
      const result = compareDateStrings('15.03.2024', '15.02.2024');
      expect(result).toBe(1);
    });
  });
});
