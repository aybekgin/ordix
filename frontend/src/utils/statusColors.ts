// SPDX-License-Identifier: AGPL-3.0-only

import type { StatusType } from '../types';

/**
 * Централизованная утилита для управления цветами статусов
 * Используется во всех компонентах для единообразного отображения
 */

export const STATUS_COLORS: Record<StatusType, string> = {
  BACKLOG: '#808080',      // серый
  PROGRESS: '#1890ff',     // синий
  FROZEN: '#faad14',       // желтый
  REVIEW: '#fa8c16',       // оранжевый
  TEST: '#f5222d',         // красный
  DONE: '#52c41a',         // зеленый
  CLOSED: '#389e0d',       // темно-зеленый
};

export const STATUS_LABELS: Record<StatusType, string> = {
  BACKLOG: 'Бэклог',
  PROGRESS: 'В работе',
  FROZEN: 'Заморожено',
  REVIEW: 'На ревью',
  TEST: 'На тесте',
  DONE: 'Исполнено',
  CLOSED: 'Закрыто',
};

export const getStatusColor = (statusType: StatusType | null | undefined): string => {
  if (!statusType) return STATUS_COLORS.BACKLOG;
  return STATUS_COLORS[statusType] || STATUS_COLORS.BACKLOG;
};

export const getStatusLabel = (statusType: StatusType | string | null | undefined): string => {
  if (!statusType) return 'Неизвестно';
  return STATUS_LABELS[statusType as StatusType] || 'Неизвестно';
};

// Конвертируем статус в числовое значение для линии тренда
export const getStatusScore = (statusType: StatusType | null | undefined): number => {
  switch (statusType) {
    case 'BACKLOG':
      return 0; // Бэклог
    case 'PROGRESS':
      return 1; // В работе
    case 'FROZEN':
      return 0.5; // Заморожено
    case 'REVIEW':
      return 1.5; // На рассмотрение
    case 'TEST':
      return 2; // На тестировании
    case 'DONE':
      return 3; // Исполнено
    case 'CLOSED':
      return 0; // Закрыто
    default:
      return 0;
  }
};
