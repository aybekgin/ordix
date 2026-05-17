// SPDX-License-Identifier: AGPL-3.0-only

import React, { useCallback, useRef } from 'react';
import { message } from 'antd';
import {
  updateIssueQuestion,
  updateIssueUpdateByDate,
  removeIssueUpdate,
  addUpdateResponsible,
  removeUpdateResponsible,
  updateIssueUpdateStatus,
} from '../utils/issueUpdaters';
import { findUpdateByColumn } from '../utils/updateLogic';
import { parseCommand } from '../utils/commandParser';
import type { Issue, StatusType } from '../types';

/**
 * Интерфейс для возвращаемого значения hook useCellEditor
 */
interface UseCellEditorReturn {
  handleCellChange: (issues: Issue[], issueId: string, date: string | null, value: string, setIssues: React.Dispatch<React.SetStateAction<Issue[]>>) => void;
  handleCellBlur: (issues: Issue[], issueId: string, date: string | null, setIssues: React.Dispatch<React.SetStateAction<Issue[]>>, issueAPI: any) => void;
  handlePaste: (e: React.ClipboardEvent<HTMLTextAreaElement>, issues: Issue[], issueId: string, date: string | null, setIssues: React.Dispatch<React.SetStateAction<Issue[]>>) => void;
  handleQuestionChange: (issues: Issue[], issueId: string, value: string, setIssues: React.Dispatch<React.SetStateAction<Issue[]>>) => void;
  handleStatusChange: (issues: Issue[], issueId: string, updateId: string | undefined, status: StatusType, setIssues: React.Dispatch<React.SetStateAction<Issue[]>>, issueAPI: any) => void;
  handleSetResponsible: (issues: Issue[], issueId: string, date: string | null, responsible: any, setIssues: React.Dispatch<React.SetStateAction<Issue[]>>) => Promise<void>;
  handleRemoveResponsible: (issues: Issue[], issueId: string, date: string | null, responsibleId: string, setIssues: React.Dispatch<React.SetStateAction<Issue[]>>) => void;
}

/**
 * Hook useCellEditor - управляет логикой редактирования ячеек
 *
 * Отвечает за:
 * - Обновление содержимого ячеек
 * - Сохранение изменений на бэкенд
 * - Обработку вставки текста (paste)
 * - Управление ответственными
 * - Изменение статусов
 *
 * @returns объект с функциями-обработчиками для редактирования ячеек
 */
export const useCellEditor = (): UseCellEditorReturn => {
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  /**
   * Обработчик изменения содержимого ячейки
   * Обновляет локальное состояние, но не сохраняет на бэкенд
   */
  const handleCellChange = useCallback(
    (
      issues: Issue[],
      issueId: string,
      date: string | null,
      value: string,
      setIssues: React.Dispatch<React.SetStateAction<Issue[]>>
    ) => {
      if (date === null) {
        // Обновляем вопрос/название задачи
        const updated = updateIssueQuestion(issues, issueId, value);
        setIssues(updated);
      } else {
        // Обновляем ячейку с датой
        const todayStr = new Date().toLocaleDateString('en-GB').split('/').reverse().join('.');
        const updated = updateIssueUpdateByDate(issues, issueId, date, { comment: value }, todayStr);
        setIssues(updated);
      }
    },
    []
  );

  /**
   * Обработчик потери фокуса ячейкой
   * Сохраняет изменения на бэкенд если есть изменения
   */
  const handleCellBlur = useCallback(
    async (
      issues: Issue[],
      issueId: string,
      date: string | null,
      setIssues: React.Dispatch<React.SetStateAction<Issue[]>>,
      issueAPI: any
    ) => {
      const issue = issues.find(i => i.id === issueId);
      if (!issue) return;

      const update = date === null ? null : findUpdateByColumn(issue, date, new Date().toLocaleDateString('en-GB').split('/').reverse().join('.'));

      if (update && update.id) {
        // Сохраняем обновление на бэкенд
        try {
          const authorId = localStorage.getItem('userId') || 'system';
          await issueAPI.updateIssueUpdate(update.id, {
            comment: update.comment,
            author_id: authorId,
          });
        } catch (error) {
          console.error('Failed to save update:', error);
          message.error('Ошибка при сохранении изменений');
        }
      }
    },
    []
  );

  /**
   * Обработчик вставки текста (paste event)
   * Разбивает многострочный текст на отдельные задачи
   */
  const handlePaste = useCallback(
    (
      e: React.ClipboardEvent<HTMLTextAreaElement>,
      issues: Issue[],
      issueId: string,
      date: string | null,
      setIssues: React.Dispatch<React.SetStateAction<Issue[]>>
    ) => {
      const pastedText = e.clipboardData.getData('text/plain');
      const rows = pastedText.split('\n').map(row => row.split('\t')).filter(row => row.some(cell => cell.trim()));

      if (rows.length === 0) return;

      // Если несколько строк - разбиваем на несколько задач
      if (rows.length > 1) {
        e.preventDefault();
        setIssues((prevIssues) => {
          const currentIndex = prevIssues.findIndex(i => i.id === issueId);
          if (currentIndex === -1) return prevIssues;

          const newIssues = [...prevIssues];
          const newTasks = rows.map((row, idx) => ({
            id: Math.random().toString(36).substr(2, 9),
            question: row[0] || '',
            updates: row.slice(1).map((cell, cellIdx) => ({
              date: `col_${cellIdx}`,
              comment: cell || '',
            })),
            isTemporary: true,
          }));

          newIssues.splice(currentIndex + 1, 0, ...newTasks);
          return newIssues;
        });
      }
    },
    []
  );

  /**
   * Обработчик изменения текста вопроса/названия задачи
   */
  const handleQuestionChange = useCallback(
    (
      issues: Issue[],
      issueId: string,
      value: string,
      setIssues: React.Dispatch<React.SetStateAction<Issue[]>>
    ) => {
      const updated = updateIssueQuestion(issues, issueId, value);
      setIssues(updated);
    },
    []
  );

  /**
   * Обработчик изменения статуса
   */
  const handleStatusChange = useCallback(
    async (
      issues: Issue[],
      issueId: string,
      updateId: string | undefined,
      status: StatusType,
      setIssues: React.Dispatch<React.SetStateAction<Issue[]>>,
      issueAPI: any
    ) => {
      if (!updateId) return;

      // Обновляем локальное состояние
      const updated = updateIssueUpdateStatus(issues, issueId, updateId, status);
      setIssues(updated);

      // Сохраняем на бэкенд
      try {
        const authorId = localStorage.getItem('userId') || 'system';
        await issueAPI.updateIssueUpdate(updateId, {
          status_type: status,
          author_id: authorId,
        });
        message.success('Статус обновлен');
      } catch (error) {
        console.error('Failed to update status:', error);
        message.error('Ошибка при обновлении статуса');
      }
    },
    []
  );

  /**
   * Обработчик добавления ответственного
   */
  const handleSetResponsible = useCallback(
    async (
      issues: Issue[],
      issueId: string,
      date: string | null,
      responsible: any,
      setIssues: React.Dispatch<React.SetStateAction<Issue[]>>
    ) => {
      const issue = issues.find(i => i.id === issueId);
      if (!issue) return;

      const update = date === null ? null : findUpdateByColumn(issue, date, new Date().toLocaleDateString('en-GB').split('/').reverse().join('.'));
      if (!update) return;

      // Добавляем ответственного в локальное состояние
      const updated = addUpdateResponsible(issues, issueId, update.id, responsible);
      setIssues(updated);
    },
    []
  );

  /**
   * Обработчик удаления ответственного
   */
  const handleRemoveResponsible = useCallback(
    (
      issues: Issue[],
      issueId: string,
      date: string | null,
      responsibleId: string,
      setIssues: React.Dispatch<React.SetStateAction<Issue[]>>
    ) => {
      const issue = issues.find(i => i.id === issueId);
      if (!issue) return;

      const update = date === null ? null : findUpdateByColumn(issue, date, new Date().toLocaleDateString('en-GB').split('/').reverse().join('.'));
      if (!update) return;

      // Удаляем ответственного из локального состояния
      const updated = removeUpdateResponsible(issues, issueId, update.id, responsibleId);
      setIssues(updated);
    },
    []
  );

  return {
    handleCellChange,
    handleCellBlur,
    handlePaste,
    handleQuestionChange,
    handleStatusChange,
    handleSetResponsible,
    handleRemoveResponsible,
  };
};

export default useCellEditor;
