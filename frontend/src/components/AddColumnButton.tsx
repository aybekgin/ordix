// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from 'react';
import { Button, DatePicker, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { projectColumnAPI } from '../services/api';

interface AddColumnButtonProps {
  projectId: string;
  onColumnAdded: (date: string) => void;
}

export default function AddColumnButton({ projectId, onColumnAdded }: AddColumnButtonProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const handleDateSelect = async (date: Dayjs | null) => {
    if (!date) return;

    const selectedDate = date.format('YYYY-MM-DD');
    const today = dayjs().format('YYYY-MM-DD');

    // Проверяем, что дата не в будущем
    if (selectedDate > today) {
      message.error(t('addColumn.futureNotAllowed'));
      return;
    }

    try {
      await projectColumnAPI.create(projectId, { date: selectedDate });
      message.success(t('addColumn.added'));
      onColumnAdded(selectedDate);
      setOpen(false);
    } catch (error: any) {
      message.error(error.response?.data?.error || t('addColumn.addFailed'));
    }
  };

  const disabledDate = (current: Dayjs) => {
    return current && current > dayjs().endOf('day');
  };

  return (
    <div style={{ position: 'relative' }}>
      {open && (
        <div
          style={{
            position: 'absolute',
            zIndex: 1000,
            top: -10,
            right: 0,
            backgroundColor: '#fff',
            padding: '8px',
            borderRadius: '4px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
          }}
        >
          <DatePicker
            autoFocus
            format="DD.MM.YYYY"
            disabledDate={disabledDate}
            onChange={handleDateSelect}
            onOpenChange={(isOpen) => {
              if (!isOpen) setOpen(false);
            }}
            picker="date"
            open={open}
          />
        </div>
      )}
      <Button
        type="default"
        shape="circle"
        icon={<PlusOutlined style={{ fontSize: '20px' }} />}
        style={{
          width: '40px',
          height: '40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '2px solid #1890ff',
          backgroundColor: '#ffffff',
          cursor: 'pointer',
        }}
        onMouseEnter={(e) => {
          const btn = e.currentTarget as HTMLButtonElement;
          btn.style.backgroundColor = '#e6f4ff';
          btn.style.boxShadow = '0 2px 8px rgba(24, 144, 255, 0.2)';
        }}
        onMouseLeave={(e) => {
          const btn = e.currentTarget as HTMLButtonElement;
          btn.style.backgroundColor = '#ffffff';
          btn.style.boxShadow = 'none';
        }}
        onClick={() => setOpen(true)}
      />
    </div>
  );
}
