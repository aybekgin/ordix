// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Select, Space, message, Popconfirm, Spin, Tag, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const [project, setProject] = useState<Project | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<ProjectMember | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    if (projectCodeParam) fetchProject();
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
      message.error(t('projects.fetchOneFailed'));
    }
  };

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const response = await projectMemberAPI.getMembers(projectId!);
      setMembers(response.data);
    } catch (error) {
      message.error(t('members.fetchFailed'));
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
      form.setFieldsValue({ userId: member.user.id, permission: member.permission });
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
        await projectMemberAPI.updatePermission(projectId!, editingMember.user.id, values.permission);
        message.success(t('members.permissionUpdated'));
      } else {
        await projectMemberAPI.addMember(projectId!, { userId: values.userId, permission: values.permission });
        message.success(t('members.added'));
      }
      setIsModalOpen(false);
      form.resetFields();
      setEditingMember(null);
      fetchMembers();
    } catch (error: any) {
      if (error.response?.data?.error) message.error(error.response.data.error);
      else if (error.errorFields) message.error(t('companies.fillRequired'));
      else message.error(t('members.saveFailed'));
    }
  };

  const handleRemove = async (userId: string) => {
    try {
      await projectMemberAPI.removeMember(projectId!, userId);
      message.success(t('members.removed'));
      fetchMembers();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('members.removeFailed'));
    }
  };

  const getPermissionColor = (permission: ProjectPermission) => {
    switch (permission) {
      case ProjectPermission.OWNER: return 'gold';
      case ProjectPermission.EDITOR: return 'blue';
      case ProjectPermission.CONTRIBUTOR: return 'green';
      case ProjectPermission.VIEWER: return 'default';
      default: return 'default';
    }
  };

  const getPermissionText = (permission: ProjectPermission) => {
    switch (permission) {
      case ProjectPermission.OWNER: return t('permissions.owner');
      case ProjectPermission.EDITOR: return t('permissions.editor');
      case ProjectPermission.CONTRIBUTOR: return t('permissions.contributor');
      case ProjectPermission.VIEWER: return t('permissions.viewer');
      default: return permission;
    }
  };

  const getAvailableUsers = () => {
    const memberUserIds = new Set(members.map((m) => m.user.id));
    return allUsers.filter((user) => !memberUserIds.has(user.id));
  };

  const columns: ColumnsType<ProjectMember> = [
    {
      title: t('common.name'),
      dataIndex: ['user', 'name'],
      key: 'name',
      render: (name: string, record) => (
        <a onClick={() => navigate(`/users/${record.user.id}/profile`)}>{name}</a>
      ),
    },
    { title: t('register.email'), dataIndex: ['user', 'email'], key: 'email' },
    { title: t('register.account'), dataIndex: ['user', 'account'], key: 'account' },
    {
      title: t('members.permission'),
      dataIndex: 'permission',
      key: 'permission',
      render: (permission: ProjectPermission) => (
        <Tag color={getPermissionColor(permission)}>{getPermissionText(permission)}</Tag>
      ),
    },
    {
      title: t('members.joined'),
      dataIndex: 'joinedAt',
      key: 'joinedAt',
      render: (date: Date) => new Date(date).toLocaleDateString(),
    },
    {
      title: t('common.actions'),
      key: 'actions',
      width: 100,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="primary"
            shape="circle"
            icon={<EditOutlined />}
            onClick={() => showModal(record)}
            title={t('members.changePermission')}
          />
          <Popconfirm
            title={t('members.removeConfirmTitle')}
            description={t('members.removeConfirmDesc')}
            onConfirm={() => handleRemove(record.user.id)}
            okText={t('common.yes')}
            cancelText={t('common.no')}
          >
            <Button type="primary" danger shape="circle" icon={<DeleteOutlined />} title={t('common.remove')} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        {project && (
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 500, color: '#262626' }}>{project.name}</h2>
        )}
        <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
          {t('members.addMember')}
        </Button>
      </div>

      <Spin spinning={loading}>
        <Table columns={columns} dataSource={members} rowKey={(r) => r.user.id} pagination={{ pageSize: 20 }} />
      </Spin>

      <Modal
        title={editingMember ? t('members.changePermission') : t('members.addMember')}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={handleCancel}
        okText={editingMember ? t('companies.update') : t('common.add')}
        cancelText={t('common.cancel')}
      >
        <Form form={form} layout="vertical">
          {!editingMember && (
            <Form.Item
              name="userId"
              label={t('members.user')}
              rules={[{ required: true, message: t('members.userRequired') }]}
            >
              <Select
                placeholder={t('members.selectUser')}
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
              <strong>{t('members.user')}:</strong> {editingMember.user.name} ({editingMember.user.account})
            </div>
          )}

          <Form.Item
            name="permission"
            label={t('members.permission')}
            rules={[{ required: true, message: t('members.permissionRequired') }]}
          >
            <Select placeholder={t('members.selectPermission')}>
              <Select.Option value={ProjectPermission.OWNER}><Tag color="gold">{t('permissions.owner')}</Tag></Select.Option>
              <Select.Option value={ProjectPermission.EDITOR}><Tag color="blue">{t('permissions.editor')}</Tag></Select.Option>
              <Select.Option value={ProjectPermission.CONTRIBUTOR}><Tag color="green">{t('permissions.contributor')}</Tag></Select.Option>
              <Select.Option value={ProjectPermission.VIEWER}><Tag color="default">{t('permissions.viewer')}</Tag></Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
