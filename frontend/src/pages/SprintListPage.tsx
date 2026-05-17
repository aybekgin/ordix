// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Space, message, Spin, Tag } from 'antd';
import { StopOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { sprintAPI } from '../services/api';
import { SprintRelease } from '../types';
import type { ColumnsType } from 'antd/es/table';

export default function SprintListPage() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { projectId } = useParams<{ projectId: string }>();
  const [sprints, setSprints] = useState<SprintRelease[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelReleaseModalOpen, setCancelReleaseModalOpen] = useState(false);
  const [selectedSprint, setSelectedSprint] = useState<SprintRelease | null>(null);
  const [projectCode, setProjectCode] = useState<string | null>(null);

  useEffect(() => {
    if (projectId) fetchSprints();
  }, [projectId]);

  const fetchSprints = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const response = await sprintAPI.getByProject(projectId);
      const sprintsList = response.data.sprints || [];
      setSprints(sprintsList);
      if (sprintsList.length > 0 && sprintsList[0].project) {
        setProjectCode(sprintsList[0].project.code);
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || t('sprints.fetchFailed'));
      setSprints([]);
    } finally {
      setLoading(false);
    }
  };

  const showCancelReleaseModal = (sprint: SprintRelease) => {
    setSelectedSprint(sprint);
    setCancelReleaseModalOpen(true);
  };

  const handleCancelRelease = async () => {
    if (!selectedSprint) return;
    try {
      await sprintAPI.cancelRelease(selectedSprint.id);
      message.success(t('sprints.cancelSuccess'));
      setCancelReleaseModalOpen(false);
      setSelectedSprint(null);
      fetchSprints();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('sprints.cancelFailed'));
    }
  };

  const dateLocale = i18n.language === 'kk' ? 'kk-KZ' : 'ru-RU';

  const columns: ColumnsType<SprintRelease> = [
    {
      title: t('sprints.releaseName'),
      dataIndex: 'name',
      key: 'name',
      render: (name: string | null, record) => (
        <a onClick={() => navigate(`/sprints/${record.id}`)} style={{ cursor: 'pointer' }}>
          {name || t('sprints.untitled')}
        </a>
      ),
    },
    {
      title: t('sprints.goal'),
      dataIndex: 'goal',
      key: 'goal',
      render: (goal: string | null) => goal || t('sprints.notSpecified'),
      ellipsis: true,
    },
    {
      title: t('sprints.releaseDate'),
      dataIndex: 'release_date',
      key: 'release_date',
      render: (date: Date) => new Date(date).toLocaleString(dateLocale),
      width: 180,
    },
    {
      title: t('sprints.stats'),
      dataIndex: 'statistics',
      key: 'statistics',
      width: 200,
      render: (statistics: string | null) => {
        if (!statistics) return <span style={{ color: '#999' }}>{t('common.noData')}</span>;
        const [completed, total] = statistics.split('.').map(Number);
        if (isNaN(completed) || isNaN(total) || total === 0) {
          return <span style={{ color: '#999' }}>{t('common.noData')}</span>;
        }
        const completedPercent = (completed / total) * 100;
        const remainingPercent = 100 - completedPercent;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ flex: 1, height: '10px', display: 'flex', borderRadius: '15px', overflow: 'hidden', border: '1px solid #d9d9d9' }}>
              {completedPercent > 0 && (
                <div style={{ width: `${completedPercent}%`, backgroundColor: '#52c41a' }} />
              )}
              {remainingPercent > 0 && (
                <div style={{ width: `${remainingPercent}%`, backgroundColor: '#1890ff' }} />
              )}
            </div>
            <span style={{ fontSize: '12px', color: '#595959', minWidth: '60px' }}>
              {completed}/{total}
            </span>
          </div>
        );
      },
    },
    {
      title: t('common.actions'),
      key: 'actions',
      width: 100,
      render: (_, record) => (
        <Space size="small">
          <Button shape="circle" icon={<EyeOutlined />} onClick={() => navigate(`/sprints/${record.id}`)} title={t('common.view')} />
          <Button type="primary" danger shape="circle" icon={<StopOutlined />} onClick={() => showCancelReleaseModal(record)} title={t('sprints.cancelRelease')} />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        {projectCode && (
          <Button onClick={() => navigate(`/projects/${projectCode}`)}>
            {t('sprints.backToProject')}
          </Button>
        )}
      </div>

      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={sprints}
          rowKey={(record) => record.id}
          pagination={{ pageSize: 20 }}
          locale={{ emptyText: t('sprints.noReleases') }}
        />
      </Spin>

      <Modal
        title={t('sprints.cancelReleaseTitle')}
        open={cancelReleaseModalOpen}
        onOk={handleCancelRelease}
        onCancel={() => { setCancelReleaseModalOpen(false); setSelectedSprint(null); }}
        okText={t('sprints.cancelRelease')}
        cancelText={t('common.close')}
        okButtonProps={{ danger: true }}
      >
        <p>
          {t('sprints.cancelConfirmQuestion')} <strong>«{selectedSprint?.name || t('sprints.untitled')}»</strong>?
        </p>
        <p style={{ marginTop: '16px', color: '#8c8c8c' }}>
          {t('sprints.cancelConfirmDesc')}
        </p>
      </Modal>
    </div>
  );
}
