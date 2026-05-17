// SPDX-License-Identifier: AGPL-3.0-only

import { Modal } from 'antd';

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
  return (
    <Modal
      title="Информация о спринте"
      open={visible}
      onCancel={onClose}
      footer={null}
      width={500}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: '8px', color: '#595959' }}>
            Название спринта
          </div>
          <div style={{ color: '#262626' }}>
            {sprintName || 'Без названия'}
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 600, marginBottom: '8px', color: '#595959' }}>
            Цель спринта
          </div>
          <div style={{ color: '#262626', whiteSpace: 'pre-wrap' }}>
            {sprintGoal || 'Не указана'}
          </div>
        </div>
      </div>
    </Modal>
  );
};
