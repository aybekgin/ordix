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
  const [unpackModalOpen, setUnpackModalOpen] = useState(false);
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

  const showUnpackModal = (sprint: SprintRelease) => {
    setSelectedSprint(sprint);
    setUnpackModalOpen(true);
  };

  const handleUnpack = async () => {
    if (!selectedSprint) return;

    try {
      await sprintAPI.unpack(selectedSprint.id);
      message.success('Спринт успешно отменён');
      setUnpackModalOpen(false);
      setSelectedSprint(null);
      fetchSprints();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Не удалось отменить спринт');
    }
  };

  const columns: ColumnsType<SprintRelease> = [
    {
      title: 'Название',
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
            onClick={() => showUnpackModal(record)}
            title="Отменить упаковку"
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1>Релизы спринтов</h1>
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
        title="Отменить упаковку спринта"
        open={unpackModalOpen}
        onOk={handleUnpack}
        onCancel={() => {
          setUnpackModalOpen(false);
          setSelectedSprint(null);
        }}
        okText="Отменить упаковку"
        cancelText="Закрыть"
        okButtonProps={{ danger: true }}
      >
        <p>
          Вы действительно хотите отменить упаковку спринта <strong>«{selectedSprint?.name || 'Без названия'}»</strong>?
        </p>
        <p style={{ marginTop: '16px', color: '#8c8c8c' }}>
          Все завершённые задачи в спринте будут возвращены в список вопросов проекта, а релиз спринта будет удалён.
        </p>
      </Modal>
    </div>
  );
}
