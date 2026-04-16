import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Table, Button, Select, Modal, message, Card, Typography, Space, Popconfirm, Tag } from 'antd';
import { UserAddOutlined, DeleteOutlined } from '@ant-design/icons';
import { projectMemberAPI, userAPI, projectAPI } from '../services/api';
import { ProjectPermission, User } from '../types';
import { useAuthStore } from '../stores/authStore';

const { Title, Text } = Typography;
const { Option } = Select;

export default function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);

  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [projectName, setProjectName] = useState('');
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedPermission, setSelectedPermission] = useState<ProjectPermission>(ProjectPermission.VIEWER);

  useEffect(() => {
    if (projectId) {
      fetchMembers();
      fetchProjectInfo();
    }
  }, [projectId]);

  const fetchProjectInfo = async () => {
    try {
      const response = await projectAPI.getById(projectId!);
      setProjectName(response.data.name);
    } catch (error) {
      console.error('Failed to fetch project info:', error);
    }
  };

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const response = await projectMemberAPI.getMembers(projectId!);
      setMembers(response.data);
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to fetch members');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const response = await userAPI.getAll();
      const existingUserIds = new Set(members.map((m) => m.user.id));
      const availableUsers = response.data.filter((user: User) => !existingUserIds.has(user.id));
      setAllUsers(availableUsers);
    } catch (error) {
      message.error('Failed to fetch users');
    }
  };

  const handleAddMember = async () => {
    if (!selectedUserId) {
      message.warning('Please select a user');
      return;
    }

    try {
      await projectMemberAPI.addMember(projectId!, {
        userId: selectedUserId,
        permission: selectedPermission
      });
      message.success('Member added successfully');
      setIsAddModalVisible(false);
      setSelectedUserId('');
      setSelectedPermission(ProjectPermission.VIEWER);
      fetchMembers();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to add member');
    }
  };

  const handleUpdatePermission = async (userId: string, newPermission: ProjectPermission) => {
    try {
      await projectMemberAPI.updatePermission(projectId!, userId, newPermission);
      message.success('Permission updated successfully');
      fetchMembers();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to update permission');
    }
  };

  const handleRemoveMember = async (userId: string, userName: string) => {
    try {
      await projectMemberAPI.removeMember(projectId!, userId);
      message.success(`${userName} removed from project`);
      fetchMembers();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to remove member');
    }
  };

  const getPermissionColor = (permission: ProjectPermission) => {
    switch (permission) {
      case ProjectPermission.OWNER:
        return 'gold';
      case ProjectPermission.EDITOR:
        return 'blue';
      case ProjectPermission.CONTRIBUTOR:
        return 'green';
      case ProjectPermission.VIEWER:
        return 'default';
      default:
        return 'default';
    }
  };

  const getPermissionDescription = (permission: ProjectPermission) => {
    switch (permission) {
      case ProjectPermission.OWNER:
        return 'Full project control';
      case ProjectPermission.EDITOR:
        return 'Edit + Create issues + Add comments';
      case ProjectPermission.CONTRIBUTOR:
        return 'Create issues + Add comments';
      case ProjectPermission.VIEWER:
        return 'Read-only access';
      default:
        return '';
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: ['user', 'name'],
      key: 'name',
    },
    {
      title: 'Account',
      dataIndex: ['user', 'account'],
      key: 'account',
    },
    {
      title: 'Email',
      dataIndex: ['user', 'email'],
      key: 'email',
    },
    {
      title: 'Permission',
      dataIndex: 'permission',
      key: 'permission',
      render: (permission: ProjectPermission, record: any) => {
        const isCurrentUser = record.user.id === currentUser?.id;
        const canEdit = !isCurrentUser;

        return (
          <Space>
            <Tag color={getPermissionColor(permission)}>{permission}</Tag>
            {canEdit ? (
              <Select
                value={permission}
                style={{ width: 140 }}
                onChange={(newPermission) => handleUpdatePermission(record.user.id, newPermission)}
                size="small"
              >
                <Option value={ProjectPermission.OWNER}>
                  <Tag color="gold">OWNER</Tag>
                </Option>
                <Option value={ProjectPermission.EDITOR}>
                  <Tag color="blue">EDITOR</Tag>
                </Option>
                <Option value={ProjectPermission.CONTRIBUTOR}>
                  <Tag color="green">CONTRIBUTOR</Tag>
                </Option>
                <Option value={ProjectPermission.VIEWER}>
                  <Tag color="default">VIEWER</Tag>
                </Option>
              </Select>
            ) : (
              <Text type="secondary">(You)</Text>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Joined',
      dataIndex: 'joinedAt',
      key: 'joinedAt',
      render: (date: Date) => new Date(date).toLocaleDateString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: any) => {
        const isCurrentUser = record.user.id === currentUser?.id;

        return !isCurrentUser ? (
          <Popconfirm
            title={`Remove ${record.user.name} from project?`}
            description="This action cannot be undone."
            onConfirm={() => handleRemoveMember(record.user.id, record.user.name)}
            okText="Yes"
            cancelText="No"
            okButtonProps={{ danger: true }}
          >
            <Button danger size="small" icon={<DeleteOutlined />}>
              Remove
            </Button>
          </Popconfirm>
        ) : (
          <Text type="secondary">-</Text>
        );
      },
    },
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <Title level={3}>{projectName} - Settings</Title>
              <Text type="secondary">Manage project members and their permissions</Text>
            </div>
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={() => {
                fetchAllUsers();
                setIsAddModalVisible(true);
              }}
            >
              Add Member
            </Button>
          </div>

          <Card title="Permission Descriptions" size="small">
            <Space direction="vertical">
              <Text>
                <Tag color="gold">OWNER</Tag> {getPermissionDescription(ProjectPermission.OWNER)}
              </Text>
              <Text>
                <Tag color="blue">EDITOR</Tag> {getPermissionDescription(ProjectPermission.EDITOR)}
              </Text>
              <Text>
                <Tag color="green">CONTRIBUTOR</Tag> {getPermissionDescription(ProjectPermission.CONTRIBUTOR)}
              </Text>
              <Text>
                <Tag color="default">VIEWER</Tag> {getPermissionDescription(ProjectPermission.VIEWER)}
              </Text>
            </Space>
          </Card>

          <Card title="Note" size="small" type="inner">
            <Text type="secondary">
              💡 Company OWNER and ADMIN have automatic full access to all projects, even if not listed here.
            </Text>
          </Card>

          <Table
            columns={columns}
            dataSource={members}
            rowKey={(record) => record.user.id}
            loading={loading}
            pagination={{ pageSize: 10 }}
          />
        </Space>
      </Card>

      <Modal
        title="Add Member to Project"
        open={isAddModalVisible}
        onOk={handleAddMember}
        onCancel={() => {
          setIsAddModalVisible(false);
          setSelectedUserId('');
          setSelectedPermission(ProjectPermission.VIEWER);
        }}
        okText="Add"
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <div>
            <Text strong>Select User:</Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              placeholder="Choose a user"
              value={selectedUserId || undefined}
              onChange={setSelectedUserId}
              showSearch
              optionFilterProp="children"
            >
              {allUsers.map((user) => (
                <Option key={user.id} value={user.id}>
                  {user.name} ({user.account})
                </Option>
              ))}
            </Select>
          </div>

          <div>
            <Text strong>Select Permission:</Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              value={selectedPermission}
              onChange={setSelectedPermission}
            >
              <Option value={ProjectPermission.EDITOR}>
                <Space>
                  <Tag color="blue">EDITOR</Tag>
                  <Text type="secondary">{getPermissionDescription(ProjectPermission.EDITOR)}</Text>
                </Space>
              </Option>
              <Option value={ProjectPermission.CONTRIBUTOR}>
                <Space>
                  <Tag color="green">CONTRIBUTOR</Tag>
                  <Text type="secondary">{getPermissionDescription(ProjectPermission.CONTRIBUTOR)}</Text>
                </Space>
              </Option>
              <Option value={ProjectPermission.VIEWER}>
                <Space>
                  <Tag color="default">VIEWER</Tag>
                  <Text type="secondary">{getPermissionDescription(ProjectPermission.VIEWER)}</Text>
                </Space>
              </Option>
            </Select>
          </div>
        </Space>
      </Modal>
    </div>
  );
}
