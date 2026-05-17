// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState } from 'react';
import { Modal, Input, DatePicker, App as AntApp } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { issueAPI } from '../services/api';

interface CreateSubtaskModalProps {
  open: boolean;
  parentIssueId: string;
  parentIssueName: string;
  projectId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CreateSubtaskModal({
  open,
  parentIssueId,
  parentIssueName,
  projectId,
  onClose,
  onSuccess,
}: CreateSubtaskModalProps) {
  const { message } = AntApp.useApp();
  const [name, setName] = useState('');
  const [dueDate, setDueDate] = useState<Dayjs | null>(dayjs().add(1, 'day'));
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      message.error('Введите название подзадачи');
      return;
    }

    if (!dueDate) {
      message.error('Установите срок выполнения');
      return;
    }

    try {
      setLoading(true);
      await issueAPI.create({
        project_id: projectId,
        name: name,
        due_date: dueDate.format('YYYY-MM-DD'),
        parent_id: parentIssueId,
      });

      message.success('Подзадача создана');
      setName('');
      setDueDate(dayjs().add(1, 'day'));
      onClose();

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Failed to create subtask:', error);
      message.error('Ошибка при создании подзадачи');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={`Создать подзадачу для "${parentIssueName}"`}
      open={open}
      onOk={handleCreate}
      onCancel={onClose}
      okText="Создать"
      cancelText="Отмена"
      loading={loading}
      confirmLoading={loading}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
            Название подзадачи:
          </label>
          <Input
            placeholder="Введите название"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onPressEnter={handleCreate}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
            Срок выполнения:
          </label>
          <DatePicker
            value={dueDate}
            onChange={setDueDate}
            format="YYYY-MM-DD"
            style={{ width: '100%' }}
          />
        </div>
      </div>
    </Modal>
  );
}
