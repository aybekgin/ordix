import React, { useState, useEffect } from 'react';
import { DatePicker, Input, Button, Spin, App as AntApp, Tag, Empty, Tooltip } from 'antd';
import { PlusOutlined, DeleteOutlined, CalendarOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { userAPI, issueAPI } from '../services/api';
import type { User } from '../types';

interface IssueDetailsPanelProps {
  issueId: string;
  dueDateStr?: string; // YYYY-MM-DD format
  onDueDateChange?: (date: string) => void;
}

interface SearchResult extends User {
  id: string;
  name: string;
  account: string;
}

export default function IssueDetailsPanel({
  issueId,
  dueDateStr,
  onDueDateChange,
}: IssueDetailsPanelProps) {
  const { message } = AntApp.useApp();
  const [dueDate, setDueDate] = useState<Dayjs | null>(
    dueDateStr ? dayjs(dueDateStr) : null
  );
  const [responsibles, setResponsibles] = useState<User[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loadingResponsibles, setLoadingResponsibles] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Загружаем ответственных при монтировании
  useEffect(() => {
    loadResponsibles();
  }, [issueId]);

  const loadResponsibles = async () => {
    try {
      setLoadingResponsibles(true);
      const response = await issueAPI.getResponsibles(issueId);
      setResponsibles(response.data);
    } catch (error) {
      console.error('Failed to load responsibles:', error);
    } finally {
      setLoadingResponsibles(false);
    }
  };

  const handleDateChange = async (date: Dayjs | null) => {
    setDueDate(date);
    if (date && onDueDateChange) {
      const dateStr = date.format('YYYY-MM-DD');
      try {
        await issueAPI.update(issueId, { due_date: dateStr });
        onDueDateChange(dateStr);
        message.success('Срок обновлен');
      } catch (error) {
        message.error('Ошибка при обновлении срока');
      }
    }
  };

  const handleSearch = async (value: string) => {
    setSearchInput(value);

    if (!value.trim()) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }

    try {
      setLoadingSearch(true);
      const response = await userAPI.search(value);
      // Фильтруем уже добавленных пользователей
      const filtered = response.data.filter(
        (user: User) => !responsibles.find((r) => r.id === user.id)
      );
      setSearchResults(filtered);
      setShowSearchDropdown(true);
    } catch (error) {
      console.error('Failed to search users:', error);
      message.error('Ошибка при поиске пользователей');
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleAddResponsible = async (user: User) => {
    try {
      await issueAPI.addResponsible(issueId, user.id);
      setResponsibles([...responsibles, user]);
      setSearchInput('');
      setSearchResults([]);
      setShowSearchDropdown(false);
      message.success('Ответственный добавлен');
    } catch (error: any) {
      console.error('Failed to add responsible:', error);
      message.error(error.response?.data?.error || 'Ошибка при добавлении ответственного');
    }
  };

  const handleRemoveResponsible = async (userId: string) => {
    try {
      await issueAPI.removeResponsible(issueId, userId);
      setResponsibles(responsibles.filter((r) => r.id !== userId));
      message.success('Ответственный удален');
    } catch (error) {
      console.error('Failed to remove responsible:', error);
      message.error('Ошибка при удалении ответственного');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '12px 0' }}>
      {/* Срок */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <label style={{ fontWeight: 500, fontSize: '14px', color: '#333' }}>
          <CalendarOutlined style={{ marginRight: '6px' }} />
          Срок
        </label>
        <DatePicker
          value={dueDate}
          onChange={handleDateChange}
          format="DD.MM.YYYY"
          style={{ width: '100%' }}
          placeholder="Выберите дату"
        />
      </div>

      {/* Ответственные */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <label style={{ fontWeight: 500, fontSize: '14px', color: '#333' }}>
          Ответственные
        </label>

        {/* Список добавленных ответственных */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', minHeight: '32px' }}>
          {loadingResponsibles ? (
            <Spin size="small" />
          ) : responsibles.length === 0 ? (
            <div style={{ color: '#999', fontSize: '12px' }}>Не назначены</div>
          ) : (
            responsibles.map((user) => (
              <Tag
                key={user.id}
                closable
                onClose={() => handleRemoveResponsible(user.id)}
                color="blue"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 8px' }}
              >
                {user.name}
              </Tag>
            ))
          )}
        </div>

        {/* Поле поиска */}
        <div style={{ position: 'relative' }}>
          <Input
            placeholder="Добавить ответственного"
            prefix={<PlusOutlined />}
            value={searchInput}
            onChange={(e) => handleSearch(e.target.value)}
            onFocus={() => searchInput && setShowSearchDropdown(true)}
            onBlur={() => setTimeout(() => setShowSearchDropdown(false), 200)}
            size="small"
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              borderBottom: '1px solid #d9d9d9',
              borderRadius: 0,
              padding: '4px 0',
            }}
          />

          {/* Dropdown с результатами поиска */}
          {showSearchDropdown && searchResults.length > 0 && (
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
            >
              {searchResults.map((user) => (
                <div
                  key={user.id}
                  onClick={() => handleAddResponsible(user)}
                  style={{
                    padding: '8px 12px',
                    cursor: 'pointer',
                    borderBottom: '1px solid #f0f0f0',
                    ':hover': { backgroundColor: '#f5f5f5' },
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLDivElement).style.backgroundColor = '#f5f5f5';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLDivElement).style.backgroundColor = '#fff';
                  }}
                >
                  <div style={{ fontWeight: 500 }}>{user.name}</div>
                  <div style={{ fontSize: '12px', color: '#999' }}>@{user.account}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
