// SPDX-License-Identifier: AGPL-3.0-only

import { Modal, Form, Input, App } from 'antd';
import { useEffect } from 'react';
import { projectAPI } from '../services/api';

interface SprintEditorModalProps {
  visible: boolean;
  projectId: string;
  initialName: string | null;
  initialGoal: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const SprintEditorModal = ({
  visible,
  projectId,
  initialName,
  initialGoal,
  onClose,
  onSuccess,
}: SprintEditorModalProps) => {
  const [form] = Form.useForm();
  const { message } = App.useApp();

  useEffect(() => {
    if (visible) {
      form.setFieldsValue({
        sprint_name: initialName || '',
        sprint_goal: initialGoal || '',
      });
    }
  }, [visible, initialName, initialGoal, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      await projectAPI.update(projectId, {
        sprint_name: values.sprint_name || null,
        sprint_goal: values.sprint_goal || null,
      });

      message.success('Спринт обновлен');
      onSuccess();
      onClose();
    } catch (error: any) {
      if (error.errorFields) {
        // Form validation error
        return;
      }
      message.error(error.response?.data?.error || 'Ошибка при обновлении спринта');
    }
  };

  return (
    <Modal
      title="Редактировать спринт"
      open={visible}
      onOk={handleSubmit}
      onCancel={onClose}
      okText="Сохранить"
      cancelText="Отмена"
      width={500}
    >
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
