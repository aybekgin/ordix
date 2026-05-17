// SPDX-License-Identifier: AGPL-3.0-only

import { Modal } from 'antd';
import { useTranslation } from 'react-i18next';

interface SprintViewModalProps {
  visible: boolean;
  sprintName: string | null;
  sprintGoal: string | null;
  onClose: () => void;
}

export const SprintViewModal = ({
  visible,
  sprintName,
  sprintGoal,
  onClose,
}: SprintViewModalProps) => {
  const { t } = useTranslation();
  return (
    <Modal
      title={t('sprintView.title')}
      open={visible}
      onCancel={onClose}
      footer={null}
      width={500}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: '8px', color: '#595959' }}>
            {t('sprintView.sprintName')}
          </div>
          <div style={{ color: '#262626' }}>
            {sprintName || t('sprints.untitled')}
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 600, marginBottom: '8px', color: '#595959' }}>
            {t('sprintView.sprintGoal')}
          </div>
          <div style={{ color: '#262626', whiteSpace: 'pre-wrap' }}>
            {sprintGoal || t('sprints.notSpecified')}
          </div>
        </div>
      </div>
    </Modal>
  );
};
