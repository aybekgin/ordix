// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState } from 'react';
import { Modal, Input, DatePicker, App as AntApp } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { issueAPI } from '../services/api';

interface CreateSubIssueModalProps {
  open: boolean;
  parentIssueId: string;
  parentIssueName: string;
  projectId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CreateSubIssueModal({
  open,
  parentIssueId,
  parentIssueName,
  projectId,
  onClose,
  onSuccess,
}: CreateSubIssueModalProps) {
  const { message } = AntApp.useApp();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [dueDate, setDueDate] = useState<Dayjs | null>(dayjs().add(1, 'day'));
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) {
      message.error(t('subIssue.nameRequired'));
      return;
    }
    if (!dueDate) {
      message.error(t('subIssue.dueRequired'));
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
      message.success(t('subIssue.created'));
      setName('');
      setDueDate(dayjs().add(1, 'day'));
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error('Failed to create sub-issue:', error);
      message.error(t('subIssue.createFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={t('subIssue.titleFor', { parent: parentIssueName })}
      open={open}
      onOk={handleCreate}
      onCancel={onClose}
      okText={t('common.create')}
      cancelText={t('common.cancel')}
      loading={loading}
      confirmLoading={loading}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
            {t('subIssue.nameLabel')}:
          </label>
          <Input
            placeholder={t('subIssue.namePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onPressEnter={handleCreate}
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
            {t('subIssue.dueLabel')}:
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
