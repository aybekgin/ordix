// SPDX-License-Identifier: AGPL-3.0-only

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

  return null;
}
