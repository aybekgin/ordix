// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState } from 'react';
import { Modal, Form, Input, message } from 'antd';

interface EscalateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEscalate: (parentProjectData?: { name: string; code?: string; description?: string }) => Promise<void>;
  projectInfo?: {
    id: string;
    name: string;
  } | null;
}

/**
 * Модалка для создания родительского проекта при эскалации
 * Показывается только когда backend вернул NO_PARENT_PROJECT
 * Owner проекта автоматически назначается из токена пользователя
 */
export const EscalateModal: React.FC<EscalateModalProps> = ({
  isOpen,
  onClose,
  onEscalate,
  projectInfo,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      // Call onEscalate with parent project data
      // Backend will create the parent and escalate the issue
      // Owner будет назначен автоматически из токена пользователя
      await onEscalate({
        name: values.name,
        code: values.code,
        description: values.description,
      });

      message.success('Родительский проект создан и задача эскалирована');
      form.resetFields();
      onClose();
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'Не удалось создать проект');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      title="Создать родительский проект"
      open={isOpen}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText="Создать и эскалировать"
      cancelText="Отмена"
      width={600}
    >
      <div>
        <p style={{ marginBottom: '16px', color: '#888' }}>
          У проекта <strong>{projectInfo?.name}</strong> нет родительского проекта.
        </p>
        <p style={{ marginBottom: '24px' }}>Создайте родительский проект для эскалации задачи:</p>

        <Form form={form} layout="vertical" requiredMark="optional">
          <Form.Item
            label="Название проекта"
            name="name"
            rules={[{ required: true, message: 'Введите название проекта' }]}
          >
            <Input placeholder="Название родительского проекта" />
          </Form.Item>

          <Form.Item
            label="Код проекта"
            name="code"
            rules={[
              { pattern: /^[A-Z0-9_-]+$/i, message: 'Только буквы, цифры, дефис и подчеркивание' },
            ]}
          >
            <Input placeholder="PROJECT_CODE (опционально)" />
          </Form.Item>

          <Form.Item label="Описание" name="description">
            <Input.TextArea rows={3} placeholder="Описание проекта (опционально)" />
          </Form.Item>
        </Form>

        <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
          После создания проект <strong>{projectInfo?.name}</strong> автоматически станет дочерним, а задача будет
          эскалирована в новый родительский проект. Вы станете владельцем (owner) нового проекта.
        </p>
      </div>
    </Modal>
  );
};

export default EscalateModal;
