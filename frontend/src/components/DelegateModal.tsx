// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Radio, Select, message } from 'antd';
import { projectAPI } from '../services/api';

interface DelegateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDelegate: (
    childProjectId?: string,
    childProjectData?: { name: string; code?: string; description?: string }
  ) => Promise<void>;
  projectInfo?: {
    id: string;
    name: string;
  } | null;
  childProjects?: Array<{ id: string; name: string; code: string }>;
}

interface Project {
  id: string;
  name: string;
  code: string;
}

/**
 * Модалка для делегирования задачи в дочерний проект
 * Показывает:
 * - Список существующих дочерних проектов (если есть) - можно выбрать
 * - Форму создания нового дочернего проекта
 */
export const DelegateModal: React.FC<DelegateModalProps> = ({
  isOpen,
  onClose,
  onDelegate,
  projectInfo,
  childProjects: initialChildProjects,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [childProjects, setChildProjects] = useState<Project[]>(initialChildProjects || []);
  const [mode, setMode] = useState<'select' | 'create'>('select'); // select existing or create new

  // Load child projects when modal opens
  useEffect(() => {
    if (isOpen && projectInfo?.id) {
      loadChildProjects();
    }
  }, [isOpen, projectInfo?.id]);

  // Set initial mode based on whether child projects exist
  useEffect(() => {
    if (childProjects.length === 0) {
      setMode('create');
    } else {
      setMode('select');
    }
  }, [childProjects]);

  const loadChildProjects = async () => {
    if (!projectInfo?.id) return;
    try {
      const response = await projectAPI.getChildren(projectInfo.id);
      setChildProjects(response.data || []);
    } catch (error) {
      console.error('Failed to load child projects:', error);
      setChildProjects([]);
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      if (mode === 'select') {
        // Delegate to existing child project
        await onDelegate(values.child_project_id);
        message.success('Задача делегирована в дочерний проект');
      } else {
        // Create new child project and delegate
        // Owner назначается автоматически из токена пользователя
        await onDelegate(undefined, {
          name: values.name,
          code: values.code,
          description: values.description,
        });
        message.success('Дочерний проект создан и задача делегирована');
      }

      form.resetFields();
      onClose();
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || 'Не удалось делегировать задачу');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  const handleModeChange = (e: any) => {
    setMode(e.target.value);
  };

  return (
    <Modal
      title="Делегировать задачу в дочерний проект"
      open={isOpen}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText={mode === 'select' ? 'Делегировать' : 'Создать и делегировать'}
      cancelText="Отмена"
      width={600}
    >
      <div>
        <p style={{ marginBottom: '16px', color: '#888' }}>
          Делегирование задачи из проекта <strong>{projectInfo?.name}</strong>.
        </p>

        {childProjects.length > 0 ? (
          <>
            <Radio.Group
              value={mode}
              onChange={handleModeChange}
              style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}
            >
              <Radio value="select">Выбрать существующий дочерний проект</Radio>
              <Radio value="create">Создать новый дочерний проект</Radio>
            </Radio.Group>

            <Form form={form} layout="vertical" requiredMark="optional">
              {mode === 'select' ? (
                <Form.Item
                  label="Дочерний проект"
                  name="child_project_id"
                  rules={[{ required: true, message: 'Выберите дочерний проект' }]}
                >
                  <Select placeholder="Выберите проект" showSearch optionFilterProp="children">
                    {childProjects.map((project) => (
                      <Select.Option key={project.id} value={project.id}>
                        {project.name} ({project.code})
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              ) : (
                <>
                  <Form.Item
                    label="Название проекта"
                    name="name"
                    rules={[{ required: true, message: 'Введите название проекта' }]}
                  >
                    <Input placeholder="Название дочернего проекта" />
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
                </>
              )}
            </Form>

            {mode === 'create' && (
              <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
                После создания новый проект автоматически станет дочерним для{' '}
                <strong>{projectInfo?.name}</strong>, а задача будет делегирована в него. Вы станете владельцем (owner) нового проекта.
              </p>
            )}
          </>
        ) : (
          <>
            <p style={{ marginBottom: '24px' }}>
              У проекта нет дочерних проектов. Создайте дочерний проект для делегирования задачи:
            </p>

            <Form form={form} layout="vertical" requiredMark="optional">
              <Form.Item
                label="Название проекта"
                name="name"
                rules={[{ required: true, message: 'Введите название проекта' }]}
              >
                <Input placeholder="Название дочернего проекта" />
              </Form.Item>

              <Form.Item
                label="Код проекта"
                name="code"
                rules={[{ pattern: /^[A-Z0-9_-]+$/i, message: 'Только буквы, цифры, дефис и подчеркивание' }]}
              >
                <Input placeholder="PROJECT_CODE (опционально)" />
              </Form.Item>

              <Form.Item label="Описание" name="description">
                <Input.TextArea rows={3} placeholder="Описание проекта (опционально)" />
              </Form.Item>
            </Form>

            <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
              После создания новый проект автоматически станет дочерним для{' '}
              <strong>{projectInfo?.name}</strong>, а задача будет делегирована в него. Вы станете владельцем (owner) нового проекта.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
};

export default DelegateModal;
