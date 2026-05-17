// SPDX-License-Identifier: AGPL-3.0-only

import { Modal, Form, Input, App } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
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
      message.success(t('sprintEditor.updated'));
      onSuccess();
      onClose();
    } catch (error: any) {
      if (error.errorFields) return;
      message.error(error.response?.data?.error || t('sprintEditor.updateFailed'));
    }
  };

  return (
    <Modal
      title={t('sprintEditor.title')}
      open={visible}
      onOk={handleSubmit}
      onCancel={onClose}
      okText={t('common.save')}
      cancelText={t('common.cancel')}
      width={500}
    >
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
