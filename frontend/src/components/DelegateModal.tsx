// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Radio, Select, message } from 'antd';
import { useTranslation } from 'react-i18next';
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

export const DelegateModal: React.FC<DelegateModalProps> = ({
  isOpen,
  onClose,
  onDelegate,
  projectInfo,
  childProjects: initialChildProjects,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [childProjects, setChildProjects] = useState<Project[]>(initialChildProjects || []);
  const [mode, setMode] = useState<'select' | 'create'>('select');

  useEffect(() => {
    if (isOpen && projectInfo?.id) {
      loadChildProjects();
    }
  }, [isOpen, projectInfo?.id]);

  useEffect(() => {
    if (childProjects.length === 0) setMode('create');
    else setMode('select');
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
        await onDelegate(values.child_project_id);
        message.success(t('delegate.delegated'));
      } else {
        await onDelegate(undefined, {
          name: values.name,
          code: values.code,
          description: values.description,
        });
        message.success(t('delegate.createdAndDelegated'));
      }
      form.resetFields();
      onClose();
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('delegate.failed'));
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
      title={t('delegate.title')}
      open={isOpen}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText={mode === 'select' ? t('delegate.okSelect') : t('delegate.okCreate')}
      cancelText={t('common.cancel')}
      width={600}
    >
      <div>
        <p style={{ marginBottom: '16px', color: '#888' }}>
          {t('delegate.fromProject')} <strong>{projectInfo?.name}</strong>.
        </p>

        {childProjects.length > 0 ? (
          <>
            <Radio.Group
              value={mode}
              onChange={handleModeChange}
              style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}
            >
              <Radio value="select">{t('delegate.selectExisting')}</Radio>
              <Radio value="create">{t('delegate.createNew')}</Radio>
            </Radio.Group>

            <Form form={form} layout="vertical" requiredMark="optional">
              {mode === 'select' ? (
                <Form.Item
                  label={t('delegate.childProject')}
                  name="child_project_id"
                  rules={[{ required: true, message: t('delegate.childRequired') }]}
                >
                  <Select placeholder={t('delegate.selectProject')} showSearch optionFilterProp="children">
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
                    label={t('delegate.projectName')}
                    name="name"
                    rules={[{ required: true, message: t('delegate.projectNameRequired') }]}
                  >
                    <Input placeholder={t('delegate.childNamePlaceholder')} />
                  </Form.Item>

                  <Form.Item
                    label={t('delegate.projectCode')}
                    name="code"
                    rules={[
                      { pattern: /^[A-Z0-9_-]+$/i, message: t('delegate.codePattern') },
                    ]}
                  >
                    <Input placeholder={t('delegate.codePlaceholder')} />
                  </Form.Item>

                  <Form.Item label={t('common.description')} name="description">
                    <Input.TextArea rows={3} placeholder={t('delegate.descPlaceholder')} />
                  </Form.Item>
                </>
              )}
            </Form>

            {mode === 'create' && (
              <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
                {t('delegate.createHint', { project: projectInfo?.name })}
              </p>
            )}
          </>
        ) : (
          <>
            <p style={{ marginBottom: '24px' }}>
              {t('delegate.noChildrenHint')}
            </p>

            <Form form={form} layout="vertical" requiredMark="optional">
              <Form.Item
                label={t('delegate.projectName')}
                name="name"
                rules={[{ required: true, message: t('delegate.projectNameRequired') }]}
              >
                <Input placeholder={t('delegate.childNamePlaceholder')} />
              </Form.Item>

              <Form.Item
                label={t('delegate.projectCode')}
                name="code"
                rules={[{ pattern: /^[A-Z0-9_-]+$/i, message: t('delegate.codePattern') }]}
              >
                <Input placeholder={t('delegate.codePlaceholder')} />
              </Form.Item>

              <Form.Item label={t('common.description')} name="description">
                <Input.TextArea rows={3} placeholder={t('delegate.descPlaceholder')} />
              </Form.Item>
            </Form>

            <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
              {t('delegate.createHint', { project: projectInfo?.name })}
            </p>
          </>
        )}
      </div>
    </Modal>
  );
};

export default DelegateModal;
