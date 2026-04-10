import { describe, it, expect } from 'vitest';
import {
  findUpdateByColumn,
  getPreviousCommentByDate,
  parseUpdateDate,
  findUpdateIndexByColumn,
  findAllUpdatesByDate,
  hasUpdates,
  getMostRecentUpdate,
  filterUpdatesByDateRange as filterUpdates,
} from '../updateLogic';
import type { Issue, DailyUpdate } from '../../types';

const createMockUpdate = (date: string, comment: string): DailyUpdate => ({
  id: `update-${date}`,
  date,
  comment,
  status_type: 'BACKLOG',
  responsibles: [],
});

const createMockIssue = (updates: DailyUpdate[]): Issue => ({
  id: 'issue-1',
  question: 'Test issue',
  updates,
  number: 1,
  project_id: 'proj-1',
  author_id: 'user-1',
  is_new: false,
  isTemporary: false,
});

describe('updateLogic', () => {
  describe('findUpdateByColumn', () => {
    it('should find update by exact date', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
        createMockUpdate('20.01.2024', 'Second update'),
      ];
      const issue = createMockIssue(updates);

      const result = findUpdateByColumn(issue, '15.01.2024', '20.01.2024');
      expect(result).toBeDefined();
      expect(result?.comment).toBe('First update');
    });

    it('should return undefined if update not found', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
      ];
      const issue = createMockIssue(updates);

      const result = findUpdateByColumn(issue, '25.01.2024', '20.01.2024');
      expect(result).toBeUndefined();
    });

    it('should handle "today" special case', () => {
      const updates = [
        createMockUpdate('today', 'Today update'),
      ];
      const issue = createMockIssue(updates);

      const result = findUpdateByColumn(issue, 'today', '20.01.2024');
      expect(result).toBeDefined();
      expect(result?.comment).toBe('Today update');
    });

    it('should handle "last" special case by finding previous comment', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
        createMockUpdate('20.01.2024', 'Second update'),
      ];
      const issue = createMockIssue(updates);

      // "last" должен найти последний комментарий перед сегодня
      const result = findUpdateByColumn(issue, 'last', '20.01.2024');
      expect(result).toBeDefined();
    });
  });

  describe('getPreviousCommentByDate', () => {
    it('should return previous comment by given date', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
        createMockUpdate('20.01.2024', 'Second update'),
      ];
      const issue = createMockIssue(updates);

      const result = getPreviousCommentByDate(issue, '25.01.2024');
      expect(result).toBeDefined();
      expect(result?.comment).toBe('Second update');
    });

    it('should return the only comment if it exists', () => {
      const updates = [
        createMockUpdate('25.01.2024', 'Future update'),
      ];
      const issue = createMockIssue(updates);

      const result = getPreviousCommentByDate(issue, '20.01.2024');
      // getPreviousCommentByDate returns the last comment even if its in the future
      expect(result).toBeDefined();
      expect(result?.comment).toBe('Future update');
    });
  });

  describe('parseUpdateDate', () => {
    it('should parse valid date string to Date object', () => {
      const result = parseUpdateDate('15.01.2024', '20.01.2024');
      expect(result).toBeInstanceOf(Date);
      expect(result.getDate()).toBe(15);
      expect(result.getMonth()).toBe(0); // January
      expect(result.getFullYear()).toBe(2024);
    });

    it('should parse "today" to today date', () => {
      const todayStr = '20.01.2024';
      const result = parseUpdateDate('today', todayStr);
      expect(result).toBeInstanceOf(Date);
      expect(result.getDate()).toBe(20);
      expect(result.getMonth()).toBe(0); // January
    });

    it('should return current date for invalid input', () => {
      const result = parseUpdateDate('invalid', '20.01.2024');
      expect(result).toBeInstanceOf(Date);
    });

    it('should handle valid dates', () => {
      const result = parseUpdateDate('15.01.2024', '20.01.2024');
      expect(result).toBeInstanceOf(Date);
      expect(result.getDate()).toBe(15);
    });
  });

  describe('findUpdateIndexByColumn', () => {
    it('should find update index by column', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
        createMockUpdate('20.01.2024', 'Second update'),
      ];
      const issue = createMockIssue(updates);

      const result = findUpdateIndexByColumn(issue, '20.01.2024', '25.01.2024');
      expect(result).toBe(1);
    });

    it('should return -1 if update not found', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
      ];
      const issue = createMockIssue(updates);

      const result = findUpdateIndexByColumn(issue, '25.01.2024', '20.01.2024');
      expect(result).toBe(-1);
    });
  });

  describe('findAllUpdatesByDate', () => {
    it('should find all updates with specific date', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
        createMockUpdate('15.01.2024', 'Another first'),
        createMockUpdate('20.01.2024', 'Second update'),
      ];
      const issue = createMockIssue(updates);

      const result = findAllUpdatesByDate(issue, '15.01.2024');
      expect(result).toHaveLength(2);
      expect(result[0].comment).toBe('First update');
      expect(result[1].comment).toBe('Another first');
    });

    it('should return empty array if no updates found', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
      ];
      const issue = createMockIssue(updates);

      const result = findAllUpdatesByDate(issue, '25.01.2024');
      expect(result).toHaveLength(0);
    });
  });

  describe('hasUpdates', () => {
    it('should return true if issue has updates', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
      ];
      const issue = createMockIssue(updates);

      expect(hasUpdates(issue)).toBe(true);
    });

    it('should return false if issue has no updates', () => {
      const issue = createMockIssue([]);
      expect(hasUpdates(issue)).toBe(false);
    });

    it('should return true even with multiple updates', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First'),
        createMockUpdate('20.01.2024', 'Second'),
      ];
      const issue = createMockIssue(updates);

      expect(hasUpdates(issue)).toBe(true);
    });
  });

  describe('getMostRecentUpdate', () => {
    it('should return last element in updates array', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'First update'),
        createMockUpdate('20.01.2024', 'Second update'),
        createMockUpdate('10.01.2024', 'Third update'),
      ];
      const issue = createMockIssue(updates);

      const result = getMostRecentUpdate(issue);
      expect(result).toBeDefined();
      expect(result?.comment).toBe('Third update');
    });

    it('should return null if no updates', () => {
      const issue = createMockIssue([]);
      const result = getMostRecentUpdate(issue);
      expect(result).toBeNull();
    });

    it('should return last element regardless of date order', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'Old update'),
        createMockUpdate('today', 'Today update'),
      ];
      const issue = createMockIssue(updates);

      const result = getMostRecentUpdate(issue);
      expect(result?.comment).toBe('Today update');
    });
  });

  describe('filterUpdatesByDateRange', () => {
    it('should filter updates between two dates', () => {
      const updates = [
        createMockUpdate('10.01.2024', 'First'),
        createMockUpdate('15.01.2024', 'Second'),
        createMockUpdate('20.01.2024', 'Third'),
        createMockUpdate('25.01.2024', 'Fourth'),
      ];
      const issue = createMockIssue(updates);
      const todayStr = '25.01.2024';

      const result = filterUpdates(issue, '15.01.2024', '20.01.2024', todayStr);
      expect(result).toHaveLength(2);
      expect(result[0].comment).toBe('Second');
      expect(result[1].comment).toBe('Third');
    });

    it('should return empty array if no updates in range', () => {
      const updates = [
        createMockUpdate('10.01.2024', 'First'),
        createMockUpdate('25.01.2024', 'Second'),
      ];
      const issue = createMockIssue(updates);
      const todayStr = '25.01.2024';

      const result = filterUpdates(issue, '15.01.2024', '20.01.2024', todayStr);
      expect(result).toHaveLength(0);
    });

    it('should include boundary dates', () => {
      const updates = [
        createMockUpdate('15.01.2024', 'Start'),
        createMockUpdate('17.01.2024', 'Middle'),
        createMockUpdate('20.01.2024', 'End'),
      ];
      const issue = createMockIssue(updates);
      const todayStr = '25.01.2024';

      const result = filterUpdates(issue, '15.01.2024', '20.01.2024', todayStr);
      expect(result).toHaveLength(3);
    });
  });
});
