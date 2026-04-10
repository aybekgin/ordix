import { describe, it, expect } from 'vitest';
import {
  updateIssueQuestion,
  updateIssueUpdateByDate,
  updateIssueUpdateById,
  removeIssueUpdate,
  setUpdateResponsibles,
  addUpdateResponsible,
  removeUpdateResponsible,
  updateIssueUpdateStatus,
  reorderIssues,
} from '../issueUpdaters';
import type { Issue, DailyUpdate } from '../../types';

const createMockUpdate = (id: string, date: string, comment: string): DailyUpdate => ({
  id,
  date,
  comment,
  status_type: 'BACKLOG',
  responsibles: [],
});

const createMockIssue = (id: string, question: string, updates: DailyUpdate[] = []): Issue => ({
  id,
  question,
  updates,
  number: 1,
  project_id: 'proj-1',
  author_id: 'user-1',
  is_new: false,
  isTemporary: false,
});

describe('issueUpdaters', () => {
  describe('updateIssueQuestion', () => {
    it('should update issue question without mutating original', () => {
      const original = [
        createMockIssue('1', 'Old question'),
        createMockIssue('2', 'Another question'),
      ];

      const result = updateIssueQuestion(original, '1', 'New question');

      // Проверяем что оригинальный массив не изменился
      expect(original[0].question).toBe('Old question');

      // Проверяем что результат имеет новый вопрос
      expect(result[0].question).toBe('New question');
      expect(result[1].question).toBe('Another question');
    });

    it('should return new array instance', () => {
      const original = [createMockIssue('1', 'Question')];
      const result = updateIssueQuestion(original, '1', 'New question');

      expect(result).not.toBe(original);
      expect(result[0]).not.toBe(original[0]);
    });

    it('should return original array if issue not found', () => {
      const original = [createMockIssue('1', 'Question')];
      const result = updateIssueQuestion(original, 'nonexistent', 'New question');

      expect(result).toEqual(original);
    });
  });

  describe('updateIssueUpdateByDate', () => {
    it('should update or create update by date', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Old comment'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = updateIssueUpdateByDate(issues, '1', '15.01.2024', 'New comment');

      expect(result[0].updates[0].comment).toBe('New comment');
    });

    it('should create new update if date not found', () => {
      const issue = createMockIssue('1', 'Question', []);
      const issues = [issue];

      const result = updateIssueUpdateByDate(issues, '1', '20.01.2024', 'New comment');

      expect(result[0].updates.length).toBe(1);
      expect(result[0].updates[0].date).toBe('20.01.2024');
      expect(result[0].updates[0].comment).toBe('New comment');
    });

    it('should not mutate original array', () => {
      const updates = [createMockUpdate('u1', '15.01.2024', 'Old')];
      const original = [createMockIssue('1', 'Q', updates)];

      const result = updateIssueUpdateByDate(original, '1', '15.01.2024', 'New');

      expect(original[0].updates[0].comment).toBe('Old');
      expect(result[0].updates[0].comment).toBe('New');
    });
  });

  describe('updateIssueUpdateById', () => {
    it('should update update by id', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Old comment'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = updateIssueUpdateById(issues, '1', 'u1', { comment: 'New comment' });

      expect(result[0].updates[0].comment).toBe('New comment');
    });

    it('should update multiple fields', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Comment'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = updateIssueUpdateById(issues, '1', 'u1', {
        comment: 'New comment',
        status_type: 'IMPROVEMENT' as any,
      });

      expect(result[0].updates[0].comment).toBe('New comment');
      expect(result[0].updates[0].status_type).toBe('IMPROVEMENT');
    });

    it('should return original if update id not found', () => {
      const updates = [createMockUpdate('u1', '15.01.2024', 'Comment')];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = updateIssueUpdateById(issues, '1', 'nonexistent', { comment: 'New' });

      expect(result[0].updates[0].comment).toBe('Comment');
    });
  });

  describe('removeIssueUpdate', () => {
    it('should remove update by id', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Comment 1'),
        createMockUpdate('u2', '20.01.2024', 'Comment 2'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = removeIssueUpdate(issues, '1', 'u1');

      expect(result[0].updates).toHaveLength(1);
      expect(result[0].updates[0].id).toBe('u2');
    });

    it('should not mutate original array', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Comment 1'),
        createMockUpdate('u2', '20.01.2024', 'Comment 2'),
      ];
      const original = [createMockIssue('1', 'Question', updates)];

      const result = removeIssueUpdate(original, '1', 'u1');

      expect(original[0].updates).toHaveLength(2);
      expect(result[0].updates).toHaveLength(1);
    });

    it('should return original if update not found', () => {
      const updates = [createMockUpdate('u1', '15.01.2024', 'Comment')];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = removeIssueUpdate(issues, '1', 'nonexistent');

      expect(result[0].updates).toHaveLength(1);
    });
  });

  describe('setUpdateResponsibles', () => {
    it('should set responsibles for update', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Comment'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];
      const responsibles = [
        { id: 'user1', name: 'User 1', account: 'user1@example.com' },
      ];

      const result = setUpdateResponsibles(issues, '1', 'u1', responsibles);

      expect(result[0].updates[0].responsibles).toEqual(responsibles);
    });

    it('should replace old responsibles', () => {
      const oldResponsibles = [
        { id: 'user1', name: 'User 1', account: 'user1@example.com' },
      ];
      const updates = [
        { ...createMockUpdate('u1', '15.01.2024', 'Comment'), responsibles: oldResponsibles },
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];
      const newResponsibles = [
        { id: 'user2', name: 'User 2', account: 'user2@example.com' },
      ];

      const result = setUpdateResponsibles(issues, '1', 'u1', newResponsibles);

      expect(result[0].updates[0].responsibles).toEqual(newResponsibles);
    });
  });

  describe('addUpdateResponsible', () => {
    it('should add responsible to update', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Comment'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];
      const responsible = { id: 'user1', name: 'User 1', account: 'user1@example.com' };

      const result = addUpdateResponsible(issues, '1', 'u1', responsible);

      expect(result[0].updates[0].responsibles).toContainEqual(responsible);
    });

    it('should not add duplicate responsible', () => {
      const responsible = { id: 'user1', name: 'User 1', account: 'user1@example.com' };
      const updates = [
        { ...createMockUpdate('u1', '15.01.2024', 'Comment'), responsibles: [responsible] },
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = addUpdateResponsible(issues, '1', 'u1', responsible);

      expect(result[0].updates[0].responsibles).toHaveLength(1);
    });
  });

  describe('removeUpdateResponsible', () => {
    it('should remove responsible from update', () => {
      const responsible1 = { id: 'user1', name: 'User 1', account: 'user1@example.com' };
      const responsible2 = { id: 'user2', name: 'User 2', account: 'user2@example.com' };
      const updates = [
        { ...createMockUpdate('u1', '15.01.2024', 'Comment'), responsibles: [responsible1, responsible2] },
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = removeUpdateResponsible(issues, '1', 'u1', 'user1');

      expect(result[0].updates[0].responsibles).toHaveLength(1);
      expect(result[0].updates[0].responsibles[0].id).toBe('user2');
    });

    it('should return original if responsible not found', () => {
      const responsible = { id: 'user1', name: 'User 1', account: 'user1@example.com' };
      const updates = [
        { ...createMockUpdate('u1', '15.01.2024', 'Comment'), responsibles: [responsible] },
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = removeUpdateResponsible(issues, '1', 'u1', 'nonexistent');

      expect(result[0].updates[0].responsibles).toHaveLength(1);
    });
  });

  describe('updateIssueUpdateStatus', () => {
    it('should update status of update', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Comment'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const result = updateIssueUpdateStatus(issues, '1', 'u1', 'DONE');

      expect(result[0].updates[0].status_type).toBe('DONE');
    });

    it('should work with different status types', () => {
      const updates = [
        createMockUpdate('u1', '15.01.2024', 'Comment'),
      ];
      const issue = createMockIssue('1', 'Question', updates);
      const issues = [issue];

      const statuses = ['BACKLOG', 'IMPROVEMENT', 'DECLINE', 'CLOSED', 'FROZEN', 'DONE', 'REVIEW', 'TEST', 'PROGRESS', 'BACKLOG'] as any[];

      statuses.forEach(status => {
        const result = updateIssueUpdateStatus(issues, '1', 'u1', status);
        expect(result[0].updates[0].status_type).toBe(status);
      });
    });
  });

  describe('reorderIssues', () => {
    it('should reorder issues by moving from old index to new index', () => {
      const issues = [
        createMockIssue('1', 'Question 1'),
        createMockIssue('2', 'Question 2'),
        createMockIssue('3', 'Question 3'),
      ];

      const result = reorderIssues(issues, 0, 2);

      expect(result[0].id).toBe('2');
      expect(result[1].id).toBe('3');
      expect(result[2].id).toBe('1');
    });

    it('should not mutate original array', () => {
      const original = [
        createMockIssue('1', 'Question 1'),
        createMockIssue('2', 'Question 2'),
        createMockIssue('3', 'Question 3'),
      ];

      const result = reorderIssues(original, 0, 2);

      expect(original[0].id).toBe('1');
      expect(result[0].id).toBe('2');
    });

    it('should handle reordering in reverse', () => {
      const issues = [
        createMockIssue('1', 'Question 1'),
        createMockIssue('2', 'Question 2'),
        createMockIssue('3', 'Question 3'),
      ];

      const result = reorderIssues(issues, 2, 0);

      expect(result[0].id).toBe('3');
      expect(result[1].id).toBe('1');
      expect(result[2].id).toBe('2');
    });

    it('should return same array if old and new index are equal', () => {
      const issues = [
        createMockIssue('1', 'Question 1'),
        createMockIssue('2', 'Question 2'),
      ];

      const result = reorderIssues(issues, 0, 0);

      expect(result).toEqual(issues);
    });
  });
});
