// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Select, Space, message, Popconfirm, Spin, Tag, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { projectMemberAPI, userAPI, projectAPI } from '../services/api';
import { Project, ProjectPermission, User } from '../types';
import type { ColumnsType } from 'antd/es/table';

interface ProjectMember {
  user: User;
  permission: ProjectPermission;
  joinedAt: Date;
}

export default function ProjectMembersPage() {
  const { projectCode: projectCodeParam } = useParams<{ projectCode: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<ProjectMember | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    if (projectCodeParam) {
      fetchProject();
    }
  }, [projectCodeParam]);

  useEffect(() => {
    if (projectId) {
      fetchMembers();
      fetchAllUsers();
    }
  }, [projectId]);

  const fetchProject = async () => {
    try {
      const response = await projectAPI.getByCode(projectCodeParam!);
      setProject(response.data);
      setProjectId(response.data.id);
    } catch (error) {
      message.error('Failed to fetch project');
    }
  };

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const response = await projectMemberAPI.getMembers(projectId!);
      setMembers(response.data);
    } catch (error) {
      message.error('Failed to fetch members');
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    try {
      const response = await userAPI.getAll();
      setAllUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users');
    }
  };

  const showModal = (member?: ProjectMember) => {
    if (member) {
      setEditingMember(member);
      form.setFieldsValue({
        userId: member.user.id,
        permission: member.permission,
      });
    } else {
      setEditingMember(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
    setEditingMember(null);
    form.resetFields();
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      if (editingMember) {
        // Update permission
        await projectMemberAPI.updatePermission(projectId!, editingMember.user.id, values.permission);
        message.success('Member permission updated successfully');
      } else {
        // Add new member
        await projectMemberAPI.addMember(projectId!, {
          userId: values.userId,
          permission: values.permission,
        });
        message.success('Member added successfully');
      }

      setIsModalOpen(false);
      form.resetFields();
      setEditingMember(null);
      fetchMembers();
    } catch (error: any) {
      if (error.response?.data?.error) {
        message.error(error.response.data.error);
      } else if (error.errorFields) {
        message.error('Please fill in all required fields');
      } else {
        message.error('Failed to save member');
      }
    }
  };

  const handleRemove = async (userId: string) => {
    try {
      await projectMemberAPI.removeMember(projectId!, userId);
      message.success('Member removed successfully');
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

  const getPermissionText = (permission: ProjectPermission) => {
    switch (permission) {
      case ProjectPermission.OWNER:
        return 'Owner';
      case ProjectPermission.EDITOR:
        return 'Editor';
      case ProjectPermission.CONTRIBUTOR:
        return 'Contributor';
      case ProjectPermission.VIEWER:
        return 'Viewer';
      default:
        return permission;
    }
  };

  const getAvailableUsers = () => {
    const memberUserIds = new Set(members.map((m) => m.user.id));
    return allUsers.filter((user) => !memberUserIds.has(user.id));
  };

  const columns: ColumnsType<ProjectMember> = [
    {
      title: 'Name',
      dataIndex: ['user', 'name'],
      key: 'name',
      render: (name: string, record) => (
        <a onClick={() => navigate(`/users/${record.user.id}/profile`)}>{name}</a>
      ),
    },
    {
      title: 'Email',
      dataIndex: ['user', 'email'],
      key: 'email',
    },
    {
      title: 'Account',
      dataIndex: ['user', 'account'],
      key: 'account',
    },
    {
      title: 'Permission',
      dataIndex: 'permission',
      key: 'permission',
      render: (permission: ProjectPermission) => (
        <Tag color={getPermissionColor(permission)}>{getPermissionText(permission)}</Tag>
      ),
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
      width: 100,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="primary"
            shape="circle"
            icon={<EditOutlined />}
            onClick={() => showModal(record)}
            title="Change Permission"
          />
          <Popconfirm
            title="Remove member"
            description="Are you sure you want to remove this member?"
            onConfirm={() => handleRemove(record.user.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button
              type="primary"
              danger
              shape="circle"
              icon={<DeleteOutlined />}
              title="Remove"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        {project && (
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 500, color: '#262626' }}>
            {project.name}
          </h2>
        )}
        <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
          Add Member
        </Button>
      </div>

      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={members}
          rowKey={(record) => record.user.id}
          pagination={{ pageSize: 20 }}
        />
      </Spin>

      <Modal
        title={editingMember ? 'Change Member Permission' : 'Add Member'}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={handleCancel}
        okText={editingMember ? 'Update' : 'Add'}
      >
        <Form form={form} layout="vertical">
          {!editingMember && (
            <Form.Item
              name="userId"
              label="User"
              rules={[{ required: true, message: 'Please select a user' }]}
            >
              <Select
                placeholder="Select user"
                showSearch
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
                options={getAvailableUsers().map((user) => ({
                  label: `${user.name} (${user.account})`,
                  value: user.id,
                }))}
              />
            </Form.Item>
          )}

          {editingMember && (
            <div style={{ marginBottom: 16 }}>
              <strong>User:</strong> {editingMember.user.name} ({editingMember.user.account})
            </div>
          )}

          <Form.Item
            name="permission"
            label="Permission"
            rules={[{ required: true, message: 'Please select a permission' }]}
          >
            <Select placeholder="Select permission">
              <Select.Option value={ProjectPermission.OWNER}>
                <Tag color="gold">Owner</Tag>
              </Select.Option>
              <Select.Option value={ProjectPermission.EDITOR}>
                <Tag color="blue">Editor</Tag>
              </Select.Option>
              <Select.Option value={ProjectPermission.CONTRIBUTOR}>
                <Tag color="green">Contributor</Tag>
              </Select.Option>
              <Select.Option value={ProjectPermission.VIEWER}>
                <Tag color="default">Viewer</Tag>
              </Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
