// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState } from 'react';
import { Modal, Form, Input, message } from 'antd';
import { useTranslation } from 'react-i18next';

interface EscalateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEscalate: (parentProjectData?: { name: string; code?: string; description?: string }) => Promise<void>;
  projectInfo?: {
    id: string;
    name: string;
  } | null;
}

export const EscalateModal: React.FC<EscalateModalProps> = ({
  isOpen,
  onClose,
  onEscalate,
  projectInfo,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      await onEscalate({
        name: values.name,
        code: values.code,
        description: values.description,
      });
      message.success(t('escalate.created'));
      form.resetFields();
      onClose();
    } catch (error: any) {
      message.error(error.response?.data?.error || error.message || t('escalate.createFailed'));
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
      title={t('escalate.title')}
      open={isOpen}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText={t('escalate.ok')}
      cancelText={t('common.cancel')}
      width={600}
    >
      <div>
        <p style={{ marginBottom: '16px', color: '#888' }}>
          {t('escalate.noParentLine1')} <strong>{projectInfo?.name}</strong> {t('escalate.noParentLine2')}
        </p>
        <p style={{ marginBottom: '24px' }}>{t('escalate.createPrompt')}</p>

        <Form form={form} layout="vertical" requiredMark="optional">
          <Form.Item
            label={t('delegate.projectName')}
            name="name"
            rules={[{ required: true, message: t('delegate.projectNameRequired') }]}
          >
            <Input placeholder={t('escalate.parentNamePlaceholder')} />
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
        </Form>

        <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
          {t('escalate.hint', { project: projectInfo?.name })}
        </p>
      </div>
    </Modal>
  );
};

export default EscalateModal;
