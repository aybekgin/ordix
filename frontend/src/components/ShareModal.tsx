// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, message, Divider } from 'antd';
import { projectAPI } from '../services/api';
import { Project } from '../types';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShare: (targetProjectId?: string, targetProjectCode?: string) => Promise<void>;
  currentProjectId: string;
  companyId: string;
}

/**
 * Modal for sharing issue with another project
 * Allows user to either:
 * 1. Paste project URL (extracts CODE from URL)
 * 2. Select project from dropdown (all projects in same company)
 */
export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  onShare,
  currentProjectId,
  companyId,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'url' | 'select'>('select');

  // Load projects when modal opens
  useEffect(() => {
    if (isOpen && companyId) {
      loadProjects();
    }
  }, [isOpen, companyId]);

  const loadProjects = async () => {
    try {
      setLoadingProjects(true);
      const response = await projectAPI.getAll();

      // Filter projects: same company + exclude current project
      const otherProjects = response.data.filter(
        (p: Project) => p.company_id === companyId && p.id !== currentProjectId
      );
      setProjects(otherProjects);
    } catch (error: any) {
      message.error('Failed to load projects');
      console.error('Error loading projects:', error);
    } finally {
      setLoadingProjects(false);
    }
  };

  /**
   * Extract project CODE from URL
   * Supports formats:
   * - http://localhost:5173/projects/BEMF
   * - http://localhost:5173/projects/BEMF?someParam=value
   * - /projects/CODE
   * - projects/CODE
   */
  const extractCodeFromUrl = (url: string): string | null => {
    try {
      // Remove query params and hash
      const cleanUrl = url.split('?')[0].split('#')[0];

      // Match pattern: .../projects/{CODE}
      const match = cleanUrl.match(/projects\/([A-Z0-9_-]+)/i);

      if (match && match[1]) {
        return match[1].toUpperCase();
      }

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
        // Extract CODE from URL
        const code = extractCodeFromUrl(values.projectUrl);
        if (!code) {
          message.error('Invalid project URL. Expected format: .../projects/CODE');
          setLoading(false);
          return;
        }
        targetProjectCode = code;
      } else if (selectedMethod === 'select' && values.projectId) {
        // Use selected project ID
        targetProjectId = values.projectId;
      } else {
        message.error('Please select a project or enter a URL');
        setLoading(false);
        return;
      }

      // Call onShare with either ID or CODE
      await onShare(targetProjectId, targetProjectCode);

      message.success('Issue shared successfully');
      form.resetFields();
      onClose();
    } catch (error: any) {
      if (error.response?.data?.code === 'ALREADY_SHARED') {
        message.error('Issue is already shared with this project');
      } else if (error.response?.data?.code === 'CANNOT_SHARE_TO_ORIGIN') {
        message.error('Cannot share issue to its origin project');
      } else if (error.response?.data?.code === 'PROJECT_NOT_FOUND') {
        message.error('Project not found');
      } else if (error.response?.data?.code === 'DIFFERENT_COMPANY') {
        message.error('Cannot share to project in different company');
      } else {
        message.error(error.response?.data?.error || error.message || 'Failed to share issue');
      }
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
      title="Расширить вопрос"
      open={isOpen}
      onOk={handleOk}
      onCancel={handleCancel}
      confirmLoading={loading}
      okText="Расширить"
      cancelText="Отмена"
      width={600}
    >
      <div style={{ marginBottom: '24px' }}>
        <p style={{ marginBottom: '16px' }}>
          Выберите проект, в который хотите расширить вопрос:
        </p>

        <Form form={form} layout="vertical" requiredMark="optional">
          {/* Project Selection Dropdown */}
          <Form.Item
            label="Выбрать проект"
            name="projectId"
            rules={selectedMethod === 'select' ? [{ required: true, message: 'Выберите проект' }] : []}
          >
            <Select
              placeholder="Выберите проект из списка"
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

          <Divider plain style={{ margin: '16px 0' }}>или</Divider>

          {/* Project URL Input */}
          <Form.Item
            label="Вставить ссылку на проект"
            name="projectUrl"
            rules={selectedMethod === 'url' ? [{ required: true, message: 'Введите URL проекта' }] : []}
            extra="Например: http://localhost:5173/projects/BEMF"
          >
            <Input
              placeholder="http://localhost:5173/projects/CODE"
              onFocus={() => setSelectedMethod('url')}
            />
          </Form.Item>
        </Form>

        <p style={{ color: '#888', fontSize: '12px', marginTop: '16px' }}>
          После расширения вопрос будет доступен в обоих проектах.
          Изменения будут синхронизироваться автоматически.
        </p>
      </div>
    </Modal>
  );
};

export default ShareModal;
