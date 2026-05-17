// SPDX-License-Identifier: AGPL-3.0-only

import React, { useMemo } from 'react';
import { getStatusInfo } from '../utils/cellRenderers';
import type { StatusType, Issue } from '../types';

/**
 * Интерфейс для пропсов компонента StatusMenu
 */
interface StatusMenuProps {
  currentStatus: StatusType | null;
  isOpen: boolean;
  onStatusChange: (status: StatusType) => void;
  onClose: () => void;
  issue?: Issue;
  projectId?: string;
}

/**
 * Список всех доступных статусов
 */
const AVAILABLE_STATUSES: readonly StatusType[] = [
  'BACKLOG',
  'PROGRESS',
  'FROZEN',
  'REVIEW',
  'TEST',
  'DONE',
  'CLOSED',
] as StatusType[];

/**
 * Компонент StatusMenu - выпадающее меню для выбора статуса
 *
 * Отвечает за:
 * - Отображение всех доступных статусов
 * - Выбор статуса из меню
 * - Подсвечивание текущего статуса
 * - Показ статус-информации (иконка, цвет)
 *
 * @param props - пропсы компонента
 */
export const StatusMenu: React.FC<StatusMenuProps> = ({
  currentStatus,
  isOpen,
  onStatusChange,
  onClose,
  issue,
  projectId,
}) => {
  // Не рендерим меню если оно закрыто
  if (!isOpen) {
    return null;
  }

  // Определяем, является ли текущий проект ORIGIN для этой задачи
  const isOriginProject = useMemo(() => {
    if (!issue || !projectId || !issue.projectLinks) {
      return true; // По умолчанию показываем все статусы
    }

    const currentLink = issue.projectLinks.find(link => link.project_id === projectId);
    return currentLink?.link_type === 'ORIGIN';
  }, [issue, projectId]);

  // Фильтруем статусы: для не-ORIGIN проектов убираем DONE и CLOSED
  const availableStatuses = useMemo(() => {
    if (isOriginProject) {
      return AVAILABLE_STATUSES;
    }
    return AVAILABLE_STATUSES.filter(status => status !== 'DONE' && status !== 'CLOSED');
  }, [isOriginProject]);

  return (
    <div
      data-status-menu="true"
      style={{
        position: 'absolute',
        top: '30px',
        left: '-20px',
        backgroundColor: '#fff',
        border: '1px solid #d9d9d9',
        borderRadius: '8px',
        zIndex: 999999,
        boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
        padding: '12px',
        display: 'flex',
        flexDirection: 'row',
        gap: '8px',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {availableStatuses.map((status) => {
        const statusInfo = getStatusInfo(status);
        const IconComponent = statusInfo.icon;
        const isSelected = currentStatus === status;

        return (
          <div
            key={status}
            onClick={(e) => {
              e.stopPropagation();
              onStatusChange(status);
              onClose();
            }}
            style={{
              padding: '8px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: isSelected ? '#e6f7ff' : '#fff',
              borderRadius: '6px',
              minWidth: '60px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = isSelected ? '#bae7ff' : '#f5f5f5';
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = isSelected ? '#e6f7ff' : '#fff';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {/* Цветной кружок со статусом */}
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: statusInfo.bgColor,
                border: `3px solid ${statusInfo.borderColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconComponent style={{ fontSize: '16px', color: statusInfo.iconColor }} />
            </div>

            {/* Название статуса */}
            <span style={{ fontSize: '10px', whiteSpace: 'nowrap', textAlign: 'center', fontWeight: isSelected ? '600' : '400' }}>
              {statusInfo.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default StatusMenu;
