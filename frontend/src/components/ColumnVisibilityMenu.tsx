// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { Dropdown, Checkbox, Button, Space } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { projectColumnAPI } from '../services/api';

interface ProjectColumn {
  id: string;
  project_id: string;
  column_date: string;
  position: number;
  is_visible: boolean;
}

interface ColumnVisibilityMenuProps {
  projectId: string;
  columns: ProjectColumn[];
  hiddenColumns: Set<string>;
  onToggleVisibility: (columnId: string, isVisible: boolean) => void;
}

export default function ColumnVisibilityMenu({
  projectId,
  columns,
  hiddenColumns,
  onToggleVisibility,
}: ColumnVisibilityMenuProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  const handleToggle = async (columnId: string, newVisibility: boolean) => {
    // Виртуальные колонки ("last", "code", "today", "sprint") не требуют API запроса
    if (columnId === 'last' || columnId === 'code' || columnId === 'today' || columnId === 'sprint') {
      onToggleVisibility(columnId, newVisibility);
      return;
    }

    setLoading(true);
    try {
      await projectColumnAPI.toggleVisibility(projectId, columnId, newVisibility);
      onToggleVisibility(columnId, newVisibility);
    } catch (error) {
      console.error('Failed to toggle column visibility:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  const menuContent = (
    <div style={{ padding: '8px', minWidth: '200px' }}>
      <div style={{ marginBottom: '8px', fontSize: '12px', color: '#999' }}>
        {t('columnVisibility.title')}
      </div>
      <Space orientation="vertical" style={{ width: '100%' }}>
        <Checkbox
          key="code"
          checked={!hiddenColumns.has('code')}
          onChange={(e) => handleToggle('code', e.target.checked)}
          disabled={loading}
        >
          №
        </Checkbox>
        <Checkbox
          key="today"
          checked={!hiddenColumns.has('today')}
          onChange={(e) => handleToggle('today', e.target.checked)}
          disabled={loading}
        >
          {t('columnVisibility.today')}
        </Checkbox>
        <Checkbox
          key="last"
          checked={!hiddenColumns.has('last')}
          onChange={(e) => handleToggle('last', e.target.checked)}
          disabled={loading}
        >
          {t('columnVisibility.previous')}
        </Checkbox>
        <Checkbox
          key="sprint"
          checked={!hiddenColumns.has('sprint')}
          onChange={(e) => handleToggle('sprint', e.target.checked)}
          disabled={loading}
        >
          {t('columnVisibility.sprintRel')}
        </Checkbox>
      </Space>
    </div>
  );

  return (
    <Dropdown
      menu={{ items: [{ key: '1', label: menuContent }] }}
      trigger={['click']}
    >
      <Button
        type="text"
        icon={<SettingOutlined />}
        style={{
          fontSize: '16px',
          color: '#666',
          padding: '0 8px',
        }}
      />
    </Dropdown>
  );
}
