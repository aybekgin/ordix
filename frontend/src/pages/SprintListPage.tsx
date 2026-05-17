// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Space, message, Spin, Tag } from 'antd';
import { StopOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { sprintAPI } from '../services/api';
import { SprintRelease } from '../types';
import type { ColumnsType } from 'antd/es/table';

export default function SprintListPage() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const [sprints, setSprints] = useState<SprintRelease[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancelReleaseModalOpen, setCancelReleaseModalOpen] = useState(false);
  const [selectedSprint, setSelectedSprint] = useState<SprintRelease | null>(null);
  const [projectCode, setProjectCode] = useState<string | null>(null);

  useEffect(() => {
    if (projectId) {
      fetchSprints();
    }
  }, [projectId]);

  const fetchSprints = async () => {
    if (!projectId) return;

    setLoading(true);
    try {
      const response = await sprintAPI.getByProject(projectId);
      const sprintsList = response.data.sprints || [];
      setSprints(sprintsList);

      // Get project code from first sprint with project relation
      if (sprintsList.length > 0 && sprintsList[0].project) {
        setProjectCode(sprintsList[0].project.code);
      }
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Не удалось загрузить список спринтов');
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
      message.success('Релиз успешно отменён');
      setCancelReleaseModalOpen(false);
      setSelectedSprint(null);
      fetchSprints();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Не удалось отменить релиз');
    }
  };

  const columns: ColumnsType<SprintRelease> = [
    {
      title: 'Название релизов',
      dataIndex: 'name',
      key: 'name',
      render: (name: string | null, record) => (
        <a
          onClick={() => navigate(`/sprints/${record.id}`)}
          style={{ cursor: 'pointer' }}
        >
          {name || 'Без названия'}
        </a>
      ),
    },
    {
      title: 'Цель',
      dataIndex: 'goal',
      key: 'goal',
      render: (goal: string | null) => goal || 'Не указана',
      ellipsis: true,
    },
    {
      title: 'Дата релиза',
      dataIndex: 'release_date',
      key: 'release_date',
      render: (date: Date) => new Date(date).toLocaleString('ru-RU'),
      width: 180,
    },
    {
      title: 'Статистика',
      dataIndex: 'statistics',
      key: 'statistics',
      width: 200,
      render: (statistics: string | null) => {
        if (!statistics) return <span style={{ color: '#999' }}>Нет данных</span>;

        const [completed, total] = statistics.split('.').map(Number);
        if (isNaN(completed) || isNaN(total) || total === 0) {
          return <span style={{ color: '#999' }}>Нет данных</span>;
        }

        const completedPercent = (completed / total) * 100;
        const remainingPercent = 100 - completedPercent;

        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                flex: 1,
                height: '10px',
                display: 'flex',
                borderRadius: '15px',
                overflow: 'hidden',
                border: '1px solid #d9d9d9',
              }}
            >
              {completedPercent > 0 && (
                <div
                  style={{
                    width: `${completedPercent}%`,
                    backgroundColor: '#52c41a',
                  }}
                />
              )}
              {remainingPercent > 0 && (
                <div
                  style={{
                    width: `${remainingPercent}%`,
                    backgroundColor: '#1890ff',
                  }}
                />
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
      title: 'Действия',
      key: 'actions',
      width: 100,
      render: (_, record) => (
        <Space size="small">
          <Button
            shape="circle"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/sprints/${record.id}`)}
            title="Просмотр"
          />
          <Button
            type="primary"
            danger
            shape="circle"
            icon={<StopOutlined />}
            onClick={() => showCancelReleaseModal(record)}
            title="Отменить релиз"
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        {projectCode && (
          <Button onClick={() => navigate(`/projects/${projectCode}`)}>
            Вернуться к проекту
          </Button>
        )}
      </div>

      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={sprints}
          rowKey={(record) => record.id}
          pagination={{ pageSize: 20 }}
          locale={{
            emptyText: 'Нет релизов спринтов',
          }}
        />
      </Spin>

      <Modal
        title="Отменить релиз спринта"
        open={cancelReleaseModalOpen}
        onOk={handleCancelRelease}
        onCancel={() => {
          setCancelReleaseModalOpen(false);
          setSelectedSprint(null);
        }}
        okText="Отменить релиз"
        cancelText="Закрыть"
        okButtonProps={{ danger: true }}
      >
        <p>
          Вы действительно хотите отменить выпуск релиза <strong>«{selectedSprint?.name || 'Без названия'}»</strong>?
        </p>
        <p style={{ marginTop: '16px', color: '#8c8c8c' }}>
          Все завершённые задачи в спринте будут возвращены в список вопросов проекта, а релиз спринта будет удалён.
        </p>
      </Modal>
    </div>
  );
}
