// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, message, Divider } from 'antd';
import { useTranslation } from 'react-i18next';
import { projectAPI } from '../services/api';
import { Project } from '../types';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShare: (targetProjectId?: string, targetProjectCode?: string) => Promise<void>;
  currentProjectId: string;
  companyId: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  onShare,
  currentProjectId,
  companyId,
}) => {
  const { t } = useTranslation();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'url' | 'select'>('select');

  useEffect(() => {
    if (isOpen && companyId) loadProjects();
  }, [isOpen, companyId]);

  const loadProjects = async () => {
    try {
      setLoadingProjects(true);
      const response = await projectAPI.getAll();
      const otherProjects = response.data.filter(
        (p: Project) => p.company_id === companyId && p.id !== currentProjectId
      );
      setProjects(otherProjects);
    } catch (error: any) {
      message.error(t('share.loadFailed'));
      console.error('Error loading projects:', error);
    } finally {
      setLoadingProjects(false);
    }
  };

  const extractCodeFromUrl = (url: string): string | null => {
    try {
      const cleanUrl = url.split('?')[0].split('#')[0];
      const match = cleanUrl.match(/projects\/([A-Z0-9_-]+)/i);
      if (match && match[1]) return match[1].toUpperCase();
      return null;
    } catch (error) {
      return null;
    }
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      let targetProjectId: string | undefined;
      let targetProjectCode: string | undefined;

      if (selectedMethod === 'url' && values.projectUrl) {
        const code = extractCodeFromUrl(values.projectUrl);
        if (!code) {
          message.error(t('share.invalidUrl'));
          setLoading(false);
          return;
        }
        targetProjectCode = code;
      } else if (selectedMethod === 'select' && values.projectId) {
        targetProjectId = values.projectId;
      } else {
        message.error(t('share.selectOrUrl'));
        setLoading(false);
        return;
      }

      await onShare(targetProjectId, targetProjectCode);
      message.success(t('share.shared'));
      form.resetFields();
      onClose();
    } catch (error: any) {
      const code = error.response?.data?.code;
      if (code === 'ALREADY_SHARED') message.error(t('share.alreadyShared'));
      else if (code === 'CANNOT_SHARE_TO_ORIGIN') message.error(t('share.cannotOrigin'));
      else if (code === 'PROJECT_NOT_FOUND') message.error(t('share.projectNotFound'));
      else if (code === 'DIFFERENT_COMPANY') message.error(t('share.differentCompany'));
      else message.error(error.response?.data?.error || error.message || t('share.failed'));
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
      title={t('share.title')}
      open={isOpen}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText={t('share.ok')}
      cancelText={t('common.cancel')}
      width={600}
    >
      <div style={{ marginBottom: '24px' }}>
        <p style={{ marginBottom: '16px' }}>{t('share.prompt')}</p>

        <Form form={form} layout="vertical" requiredMark="optional">
          <Form.Item
            label={t('share.selectProject')}
            name="projectId"
            rules={selectedMethod === 'select' ? [{ required: true, message: t('share.selectRequired') }] : []}
          >
            <Select
              placeholder={t('share.selectFromList')}
              loading={loadingProjects}
              showSearch
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
              options={projects.map((p) => ({
                label: `${p.code} - ${p.name}`,
                value: p.id,
              }))}
              onFocus={() => setSelectedMethod('select')}
            />
          </Form.Item>

          <Divider plain style={{ margin: '16px 0' }}>{t('share.or')}</Divider>

          <Form.Item
            label={t('share.pasteUrl')}
            name="projectUrl"
            rules={selectedMethod === 'url' ? [{ required: true, message: t('share.urlRequired') }] : []}
            extra={t('share.urlExample')}
          >
            <Input
              placeholder="http://localhost:5173/projects/CODE"
              onFocus={() => setSelectedMethod('url')}
            />
          </Form.Item>
        </Form>

        <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
          {t('share.hint')}
        </p>
      </div>
    </Modal>
  );
};

export default ShareModal;
