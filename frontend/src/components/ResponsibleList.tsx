// SPDX-License-Identifier: AGPL-3.0-only

import React, { useMemo } from 'react';
import { Button, Input } from 'antd';
import { UserOutlined, UserAddOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import type { User } from '../types';

/**
 * Интерфейс для пропсов компонента ResponsibleList
 */
interface ResponsibleListProps {
  responsibles: User[];
  isEditing: boolean;
  searchInput: string;
  searchResults: any[];
  selectedIndex: number;

  // Handlers
  onRemoveResponsible: (responsibleId: string) => void;
  onStartEditing: () => void;
  onSearchChange: (query: string) => void;
  onSearchSelect: (user: any) => void;
  onSearchKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onStopEditing: () => void;
}

/**
 * Компонент ResponsibleList - список ответственных и поиск
 *
 * Отвечает за:
 * - Отображение списка назначенных ответственных
 * - Кнопка удаления ответственного
 * - Поле поиска для добавления новых ответственных
 * - Выпадающий список результатов поиска
 * - Обработка клавиатурной навигации
 *
 * @param props - пропсы компонента
 */
export const ResponsibleList: React.FC<ResponsibleListProps> = ({
  responsibles,
  isEditing,
  searchInput,
  searchResults,
  selectedIndex,
  onRemoveResponsible,
  onStartEditing,
  onSearchChange,
  onSearchSelect,
  onSearchKeyDown,
  onStopEditing,
}) => {
  const { t } = useTranslation();
  console.log('🎯 ResponsibleList render:', {
    isEditing,
    searchResultsCount: searchResults.length,
    onSearchSelect: typeof onSearchSelect,
  });

  return (
    <>
      {/* Показываем выбранных ответственных */}
      {responsibles.map((responsible) => (
        <div key={responsible.id} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '12px', color: '#666', whiteSpace: 'nowrap' }}>
            {responsible.name}
          </span>
          <Button
            type="text"
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveResponsible(responsible.id);
            }}
            style={{ padding: '0 4px', minWidth: 'auto', height: 'auto', color: '#999' }}
          >
            ✕
          </Button>
        </div>
      ))}

      {/* Поле поиска или кнопка добавления */}
      {isEditing ? (
        <div style={{ position: 'relative', width: '200px', flexShrink: 0 }}>
          <Input
            autoFocus
            placeholder={t('responsibles.searchPlaceholder')}
            prefix={<UserOutlined />}
            value={searchInput}
            onChange={(e) => {
              onSearchChange(e.target.value);
            }}
            onKeyDown={onSearchKeyDown}
            onBlur={() => {
              setTimeout(() => {
                onStopEditing();
              }, 200);
            }}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              outline: 'none',
              boxShadow: 'none',
              borderRadius: '0',
              padding: '0',
              margin: '0',
              width: '100%',
            }}
          />

          {/* Выпадающий список результатов поиска */}
          {searchResults.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                backgroundColor: '#fff',
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
                marginTop: '4px',
                zIndex: 1000,
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                maxHeight: '200px',
                overflowY: 'auto',
              }}
              onMouseDown={(e) => {
                console.log('🎯 Dropdown container mousedown');
              }}
            >
              {searchResults.map((user: any, index: number) => {
                console.log('🎯 Rendering search result:', user.name);
                return (
                  <div
                    key={user.id}
                    onClick={(e) => {
                      console.log('🎯 onClick triggered for:', user);
                      e.preventDefault();
                      e.stopPropagation();
                      onSearchSelect(user);
                    }}
                    onMouseDown={(e) => {
                      console.log('🎯 onMouseDown triggered for:', user);
                      e.preventDefault();
                      e.stopPropagation();
                      onSearchSelect(user);
                    }}
                    onPointerDown={(e) => {
                      console.log('🎯 onPointerDown triggered for:', user);
                    }}
                    style={{
                      padding: '8px 12px',
                      cursor: 'pointer',
                      borderBottom: '1px solid #f0f0f0',
                      backgroundColor: selectedIndex === index ? '#e6f7ff' : '#fff',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#e6f7ff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = selectedIndex === index ? '#e6f7ff' : '#fff';
                    }}
                  >
                    <div style={{ fontWeight: 500, fontSize: '14px' }}>{user.name}</div>
                    <div style={{ fontSize: '12px', color: '#999' }}>@{user.account}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <Button
          type="text"
          size="small"
          icon={<UserAddOutlined />}
          onClick={(e) => {
            e.stopPropagation();
            onStartEditing();
          }}
          style={{
            padding: '2px',
            minWidth: '20px',
            height: '20px',
            width: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            fontSize: '12px',
            color: '#fff',
            border: 'none',
            backgroundColor: '#1890ff'
          }}
          title={t('responsibles.add')}
        />
      )}
    </>
  );
};

export default ResponsibleList;
