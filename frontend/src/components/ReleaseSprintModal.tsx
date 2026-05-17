// SPDX-License-Identifier: AGPL-3.0-only

import { Modal, Form, Input, App, Alert } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { projectAPI } from '../services/api';

interface ReleaseSprintModalProps {
  visible: boolean;
  projectId: string;
  initialName: string | null;
  initialGoal: string | null;
  issuesCount: number;
  onClose: () => void;
  onSuccess: () => void;
}

export const ReleaseSprintModal = ({
  visible,
  projectId,
  initialName,
  initialGoal,
  issuesCount,
  onClose,
  onSuccess,
}: ReleaseSprintModalProps) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      form.setFieldsValue({
        sprint_name: initialName || '',
        sprint_goal: initialGoal || '',
      });
      setError(null);
    }
  }, [visible, initialName, initialGoal, form]);

  const handleSubmit = async () => {
    try {
      setError(null);
      const values = await form.validateFields();
      if (values.sprint_name !== initialName || values.sprint_goal !== initialGoal) {
        await projectAPI.update(projectId, {
          sprint_name: values.sprint_name || null,
          sprint_goal: values.sprint_goal || null,
        });
      }
      await projectAPI.releaseSprint(projectId);
      message.success(t('releaseSprint.released'));
      onSuccess();
      onClose();
    } catch (error: any) {
      if (error.errorFields) return;
      setError(error.response?.data?.error || t('releaseSprint.failed'));
    }
  };

  return (
    <Modal
      title={t('releaseSprint.title')}
      open={visible}
      onOk={handleSubmit}
      onCancel={onClose}
      okText={t('releaseSprint.ok')}
      cancelText={t('common.cancel')}
      width={500}
    >
      {error && (
        <Alert
          message={error}
          type="error"
          closable
          onClose={() => setError(null)}
          style={{ marginBottom: '16px' }}
        />
      )}

      <div style={{ marginBottom: '16px' }}>
        <p><strong>{t('releaseSprint.issuesInSprint')}:</strong> {issuesCount}</p>
        <p style={{ color: '#8c8c8c', fontSize: '13px' }}>
          {t('releaseSprint.hint')}
        </p>
      </div>

      <Form form={form} layout="vertical">
        <Form.Item label={t('sprintView.sprintName')} name="sprint_name">
          <Input placeholder={t('sprintEditor.namePlaceholder')} />
        </Form.Item>

        <Form.Item label={t('sprintView.sprintGoal')} name="sprint_goal">
          <Input.TextArea placeholder={t('sprintEditor.goalPlaceholder')} rows={4} />
        </Form.Item>
      </Form>
    </Modal>
  );
};
