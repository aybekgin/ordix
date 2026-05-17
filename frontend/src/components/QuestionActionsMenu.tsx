// SPDX-License-Identifier: AGPL-3.0-only

import React from 'react';
import { ArrowUpOutlined, ArrowDownOutlined, BorderHorizontalOutlined, PlusOutlined, DisconnectOutlined, DeleteOutlined, BugOutlined, ReloadOutlined } from '@ant-design/icons';

/**
 * Интерфейс для пропсов компонента QuestionActionsMenu
 */
interface QuestionActionsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onEscalate?: () => void;
  onDelegate?: () => void;
  onShare?: () => void;
  onAdopt?: () => void;
  onUnlink?: () => void;
  onDelete?: () => void;
  onMarkAsBug?: () => void;
  onMarkAsRoutine?: () => void;
  isOriginIssue?: boolean; // true если задача создана в текущем проекте (ORIGIN)
  issueType?: 'REGULAR' | 'BUG' | 'ROUTINE';
}

/**
 * Тип действия над вопросом
 */
type ActionType = 'escalate' | 'delegate' | 'share' | 'adopt' | 'unlink' | 'delete' | 'bug' | 'routine';

/**
 * Информация о действии
 */
interface ActionInfo {
  key: ActionType;
  label: string;
  icon: React.ComponentType<any>;
  color: string;
  bgColor: string;
}

/**
 * Список всех доступных действий для ORIGIN задач
 */
const ORIGIN_ACTIONS: ActionInfo[] = [
  {
    key: 'bug',
    label: 'Баг',
    icon: BugOutlined,
    color: '#fa8c16',
    bgColor: '#fff7e6',
  },
  {
    key: 'routine',
    label: 'Рутина',
    icon: ReloadOutlined,
    color: '#13c2c2',
    bgColor: '#e6fffb',
  },
  {
    key: 'escalate',
    label: 'Эскалировать',
    icon: ArrowUpOutlined,
    color: '#ff4d4f',
    bgColor: '#fff1f0',
  },
  {
    key: 'delegate',
    label: 'Делегировать',
    icon: ArrowDownOutlined,
    color: '#1890ff',
    bgColor: '#e6f7ff',
  },
  {
    key: 'share',
    label: 'Расширить',
    icon: BorderHorizontalOutlined,
    color: '#52c41a',
    bgColor: '#f6ffed',
  },
  {
    key: 'adopt',
    label: 'Подвопрос',
    icon: PlusOutlined,
    color: '#722ed1',
    bgColor: '#f9f0ff',
  },
  {
    key: 'delete',
    label: 'Удалить',
    icon: DeleteOutlined,
    color: '#ff4d4f',
    bgColor: '#fff1f0',
  },
];

/**
 * Список действий для задач из других проектов (не ORIGIN)
 */
const NON_ORIGIN_ACTIONS: ActionInfo[] = [
  {
    key: 'unlink',
    label: 'Отвязать',
    icon: DisconnectOutlined,
    color: '#ff4d4f',
    bgColor: '#fff1f0',
  },
];

/**
 * Компонент QuestionActionsMenu - выпадающее меню для действий с вопросом
 *
 * Отвечает за:
 * - Отображение всех доступных действий
 * - Обработку выбора действия
 * - Показ иконок и названий действий
 *
 * @param props - пропсы компонента
 */
export const QuestionActionsMenu: React.FC<QuestionActionsMenuProps> = ({
  isOpen,
  onClose,
  onEscalate,
  onDelegate,
  onShare,
  onAdopt,
  onUnlink,
  onDelete,
  onMarkAsBug,
  onMarkAsRoutine,
  isOriginIssue = true, // По умолчанию считаем ORIGIN
  issueType = 'REGULAR',
}) => {
  // Не рендерим меню если оно закрыто
  if (!isOpen) {
    return null;
  }

  // Выбираем список действий в зависимости от типа задачи
  let availableActions = isOriginIssue ? ORIGIN_ACTIONS : NON_ORIGIN_ACTIONS;

  // Update bug/routine labels based on current issueType
  if (isOriginIssue) {
    availableActions = availableActions.map((action) => {
      if (action.key === 'bug') {
        return {
          ...action,
          label: issueType === 'BUG' ? 'Обычный' : 'Баг',
        };
      }
      if (action.key === 'routine') {
        return {
          ...action,
          label: issueType === 'ROUTINE' ? 'Обычный' : 'Рутина',
        };
      }
      return action;
    });
  }

  const handleActionClick = (actionKey: ActionType) => {
    switch (actionKey) {
      case 'bug':
        onMarkAsBug?.();
        break;
      case 'routine':
        onMarkAsRoutine?.();
        break;
      case 'escalate':
        onEscalate?.();
        break;
      case 'delegate':
        onDelegate?.();
        break;
      case 'share':
        onShare?.();
        break;
      case 'adopt':
        onAdopt?.();
        break;
      case 'unlink':
        onUnlink?.();
        break;
      case 'delete':
        onDelete?.();
        break;
    }
    onClose();
  };

  return (
    <div
      data-question-actions-menu="true"
      style={{
        position: 'absolute',
        top: '100%',
        left: '50%',
        transform: 'translateX(-50%)',
        backgroundColor: '#fff',
        border: 0,
        borderRadius: '8px',
        zIndex: 9999999,
        boxShadow: 'rgb(255 255 255) 0px 0px 15px 16px',
        padding: '12px',
        display: 'flex',
        flexDirection: 'row',
        gap: '8px',
        marginTop: '8px',
        pointerEvents: 'auto',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {availableActions.map((action) => {
        const IconComponent = action.icon;

        return (
          <div
            key={action.key}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleActionClick(action.key);
            }}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            style={{
              padding: '8px',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#fff',
              borderRadius: '6px',
              minWidth: '80px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f5f5f5';
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#fff';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {/* Иконка действия */}
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: action.bgColor,
                border: `2px solid ${action.color}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconComponent style={{ fontSize: '16px', color: action.color }} />
            </div>

            {/* Название действия */}
            <span style={{ fontSize: '10px', whiteSpace: 'nowrap', textAlign: 'center', fontWeight: '400' }}>
              {action.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default QuestionActionsMenu;
