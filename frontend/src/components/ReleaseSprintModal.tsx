// SPDX-License-Identifier: AGPL-3.0-only

import { Modal, Form, Input, App, Alert } from 'antd';
import { useEffect, useState } from 'react';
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
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      form.setFieldsValue({
        sprint_name: initialName || '',
        sprint_goal: initialGoal || '',
      });
      setError(null); // Clear error when opening
    }
  }, [visible, initialName, initialGoal, form]);

  const handleSubmit = async () => {
    try {
      setError(null);
      const values = await form.validateFields();

      // Update project sprint fields if changed
      if (values.sprint_name !== initialName || values.sprint_goal !== initialGoal) {
        await projectAPI.update(projectId, {
          sprint_name: values.sprint_name || null,
          sprint_goal: values.sprint_goal || null,
        });
      }

      // Release sprint
      await projectAPI.releaseSprint(projectId);

      message.success('Релиз выпущен');
      onSuccess();
      onClose();
    } catch (error: any) {
      if (error.errorFields) {
        // Form validation error
        return;
      }
      const errorMessage = error.response?.data?.error || 'Ошибка при выпуске релиза';
      setError(errorMessage);
    }
  };

  return (
    <Modal
      title="Выпустить релиз"
      open={visible}
      onOk={handleSubmit}
      onCancel={onClose}
      okText="Выпустить"
      cancelText="Отмена"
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
        <p><strong>Вопросов в спринте:</strong> {issuesCount}</p>
        <p style={{ color: '#8c8c8c', fontSize: '13px' }}>
          Завершённые вопросы (Закрыто/Исполнено) будут архивированы. Незавершённые останутся в следующем спринте.
        </p>
      </div>

      <Form form={form} layout="vertical">
        <Form.Item
          label="Название спринта"
          name="sprint_name"
        >
          <Input placeholder="Спринт 1" />
        </Form.Item>

        <Form.Item
          label="Цель спринта"
          name="sprint_goal"
        >
          <Input.TextArea
            placeholder="Описание целей спринта"
            rows={4}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
