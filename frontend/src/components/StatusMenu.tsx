import React, { useMemo } from 'react';
import { getStatusInfo } from '../utils/cellRenderers';
import type { StatusType } from '../types';

/**
 * Интерфейс для пропсов компонента StatusMenu
 */
interface StatusMenuProps {
  currentStatus: StatusType | null;
  isOpen: boolean;
  onStatusChange: (status: StatusType) => void;
  onClose: () => void;
}

/**
 * Список всех доступных статусов
 */
const AVAILABLE_STATUSES = [
  'NORMAL',
  'IMPROVEMENT',
  'DECLINE',
  'CLOSED',
  'FROZEN',
  'DONE',
  'REVIEW',
  'TEST',
  'PROGRESS',
  'BACKLOG',
] as const;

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
}) => {
  // Не рендерим меню если оно закрыто
  if (!isOpen) {
    return null;
  }

  return (
    <div
      data-status-menu="true"
      style={{
        position: 'absolute',
        top: '25px',
        left: 0,
        backgroundColor: '#fff',
        border: '1px solid #d9d9d9',
        borderRadius: '4px',
        zIndex: 1000,
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        minWidth: '150px',
        maxHeight: '400px',
        overflowY: 'auto',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {AVAILABLE_STATUSES.map((status) => {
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
              padding: '8px 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              borderBottom: '1px solid #f0f0f0',
              backgroundColor: isSelected ? '#e6f7ff' : '#fff',
              transition: 'background-color 0.2s ease',
            }}
            onMouseEnter={(e) => {
              if (!isSelected) {
                e.currentTarget.style.backgroundColor = '#f5f5f5';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = isSelected ? '#e6f7ff' : '#fff';
            }}
          >
            {/* Цветной кружок со статусом */}
            <div
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                backgroundColor: statusInfo.bgColor,
                border: `2px solid ${statusInfo.borderColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconComponent style={{ fontSize: '8px', color: statusInfo.iconColor }} />
            </div>

            {/* Название статуса */}
            <span style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
              {statusInfo.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default StatusMenu;
