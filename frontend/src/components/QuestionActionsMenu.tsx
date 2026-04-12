import React from 'react';
import { ArrowUpOutlined, ArrowDownOutlined, BorderHorizontalOutlined, PlusOutlined } from '@ant-design/icons';

/**
 * Интерфейс для пропсов компонента QuestionActionsMenu
 */
interface QuestionActionsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onEscalate?: () => void;
  onDelegate?: () => void;
  onExpand?: () => void;
  onAdopt?: () => void;
}

/**
 * Тип действия над вопросом
 */
type ActionType = 'escalate' | 'delegate' | 'expand' | 'adopt';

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
 * Список всех доступных действий
 */
const AVAILABLE_ACTIONS: ActionInfo[] = [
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
    key: 'expand',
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
  onExpand,
  onAdopt,
}) => {
  console.log('QuestionActionsMenu render, isOpen:', isOpen, 'onAdopt:', onAdopt);

  // Не рендерим меню если оно закрыто
  if (!isOpen) {
    return null;
  }

  const handleActionClick = (actionKey: ActionType) => {
    console.log('handleActionClick called with actionKey:', actionKey);
    switch (actionKey) {
      case 'escalate':
        onEscalate?.();
        break;
      case 'delegate':
        onDelegate?.();
        break;
      case 'expand':
        onExpand?.();
        break;
      case 'adopt':
        console.log('adopt action clicked, onAdopt:', onAdopt);
        onAdopt?.();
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
      onClick={(e) => {
        console.log('Menu container clicked');
        e.stopPropagation();
      }}
    >
      {AVAILABLE_ACTIONS.map((action) => {
        const IconComponent = action.icon;

        return (
          <div
            key={action.key}
            onMouseDown={(e) => {
              console.log('Action button MOUSEDOWN:', action.key, action.label);
              e.preventDefault();
              e.stopPropagation();
              handleActionClick(action.key);
            }}
            onClick={(e) => {
              console.log('Action button clicked:', action.key, action.label);
              e.preventDefault();
              e.stopPropagation();
              handleActionClick(action.key);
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
