// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, message, Popconfirm, Spin, Tabs, Select, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { userAPI, companyAPI, projectAPI } from '../services/api';
import { CompanyRole, ProjectPermission, Company, Project } from '../types';

interface User {
  id: string;
  name: string;
  email: string;
  account: string;
  created_at: string;
  updated_at: string;
}

interface CompanyWithRole {
  company: Company;
  role: CompanyRole;
}

interface UserCompanyMembership {
  companyId: string;
  role: CompanyRole;
}

interface UserProjectMembership {
  projectId: string;
  permission: ProjectPermission;
}

export default function UsersPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [companies, setCompanies] = useState<CompanyWithRole[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();

  // User memberships
  const [userCompanies, setUserCompanies] = useState<UserCompanyMembership[]>([]);
  const [userProjects, setUserProjects] = useState<UserProjectMembership[]>([]);

  useEffect(() => {
    fetchUsers();
    fetchCompanies();
    fetchProjects();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await userAPI.getAll();
      setUsers(response.data);
    } catch (error) {
      message.error(t('users.fetchFailed'));
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const response = await companyAPI.getAll();
      setCompanies(response.data);
    } catch (error) {
      message.error(t('companies.fetchFailed'));
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await projectAPI.getTree();
      setProjects(response.data);
    } catch (error) {
      message.error(t('projects.fetchFailed'));
    }
  };

  const showModal = async (user?: User) => {
    if (user) {
      setEditingUser(user);
      form.setFieldsValue(user);

      // Load user's company and project memberships from API
      try {
        const [companiesRes, projectsRes] = await Promise.all([
          userAPI.getCompanyMemberships(user.id),
          userAPI.getProjectMemberships(user.id),
        ]);

        setUserCompanies(
          companiesRes.data.map((m: any) => ({
            companyId: m.company_id,
            role: m.role,
          }))
        );

        setUserProjects(
          projectsRes.data.map((m: any) => ({
            projectId: m.project_id,
            permission: m.permission,
          }))
        );
      } catch (error) {
        message.error(t('users.membershipsLoadFailed'));
        setUserCompanies([]);
        setUserProjects([]);
      }
    } else {
      setEditingUser(null);
      form.resetFields();
      setUserCompanies([]);
      setUserProjects([]);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      const submitData = { ...values };

      let userId: string;

      if (editingUser) {
        await userAPI.update(editingUser.id, submitData);
        userId = editingUser.id;
        message.success(t('users.updated'));
      } else {
        const response = await userAPI.create(submitData);
        userId = response.data.user.id;
        message.success(t('users.created'));
      }

      // Save company and project memberships
      try {
        await Promise.all([
          userAPI.updateCompanyMemberships(userId, userCompanies),
          userAPI.updateProjectMemberships(userId, userProjects),
        ]);
      } catch (error) {
        message.warning(t('users.partialMemberships'));
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('projects.opFailed'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await userAPI.delete(id);
      message.success(t('users.deleted'));
      fetchUsers();
    } catch (error) {
      message.error(t('users.deleteFailed'));
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'OWNER':
        return 'gold';
      case 'ADMIN':
        return 'blue';
      case 'MEMBER':
        return 'green';
      case 'VIEWER':
        return 'default';
      default:
        return 'default';
    }
  };

  const getRoleText = (role: string) => {
    switch (role) {
      case 'OWNER': return t('roles.owner');
      case 'ADMIN': return t('roles.admin');
      case 'MEMBER': return t('roles.member');
      case 'VIEWER': return t('roles.viewer');
      default: return role;
    }
  };

  const columns = [
    {
      title: t('common.name'),
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (name: string, record: User) => (
        <a onClick={() => navigate(`/users/${record.id}/profile`)}>{name}</a>
      ),
    },
    { title: t('register.email'), dataIndex: 'email', key: 'email', width: 250 },
    { title: t('register.account'), dataIndex: 'account', key: 'account', width: 150 },
    {
      title: t('common.actions'),
      key: 'actions',
      width: 100,
      render: (_: any, record: User) => (
        <Space size="small">
          <Button type="primary" shape="circle" icon={<EditOutlined />} onClick={() => showModal(record)} title={t('common.edit')} />
          <Popconfirm
            title={t('users.deleteTitle')}
            description={t('users.deleteConfirm')}
            onConfirm={() => handleDelete(record.id)}
            okText={t('common.yes')}
            cancelText={t('common.no')}
          >
            <Button type="primary" danger shape="circle" icon={<DeleteOutlined />} title={t('common.delete')} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
          {t('users.addUser')}
        </Button>
      </div>

      {/* Table */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Spin spinning={loading}>
          <Table
            columns={columns}
            dataSource={users}
            loading={loading}
            rowKey="id"
            pagination={{ pageSize: 50 }}
            style={{ width: '100%' }}
            scroll={{ x: true }}
            size="middle"
          />
        </Spin>
      </div>

      <Modal
        title={editingUser ? t('users.editUser') : t('users.addUser')}
        open={isModalOpen}
        onOk={() => form.submit()}
        onCancel={() => setIsModalOpen(false)}
        okText={t('common.ok')}
        cancelText={t('common.cancel')}
        width={800}
      >
        <Tabs
          defaultActiveKey="basic"
          items={[
            {
              key: 'basic',
              label: t('users.basicInfo'),
              children: (
                <Form form={form} onFinish={handleSubmit} layout="vertical">
                  <Form.Item label={t('common.name')} name="name" rules={[{ required: true, message: t('users.nameRequired') }]}>
                    <Input placeholder={t('users.namePlaceholder')} />
                  </Form.Item>
                  <Form.Item label={t('register.email')} name="email" rules={[{ required: true, type: 'email', message: t('users.emailInvalid') }]}>
                    <Input placeholder="email@example.com" />
                  </Form.Item>
                  <Form.Item label={t('register.account')} name="account" rules={[{ required: true, message: t('users.accountRequired') }]}>
                    <Input placeholder={t('users.accountPlaceholder')} />
                  </Form.Item>
                </Form>
              ),
            },
            {
              key: 'companies',
              label: t('users.companyMemberships'),
              children: (
                <div>
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Button
                      type="dashed"
                      icon={<PlusOutlined />}
                      onClick={() => {
                        setUserCompanies([...userCompanies, { companyId: '', role: CompanyRole.VIEWER }]);
                      }}
                      block
                    >
                      {t('users.addCompany')}
                    </Button>
                    {userCompanies.map((membership, index) => (
                      <Space key={index} style={{ width: '100%' }}>
                        <Select
                          placeholder={t('users.selectCompany')}
                          style={{ width: 300 }}
                          value={membership.companyId || undefined}
                          onChange={(companyId) => {
                            const updated = [...userCompanies];
                            updated[index].companyId = companyId;
                            setUserCompanies(updated);
                          }}
                        >
                          {companies.map((c) => (
                            <Select.Option key={c.company.id} value={c.company.id}>
                              {c.company.name}
                            </Select.Option>
                          ))}
                        </Select>
                        <Select
                          placeholder={t('members.selectRole')}
                          style={{ width: 200 }}
                          value={membership.role}
                          onChange={(role) => {
                            const updated = [...userCompanies];
                            updated[index].role = role;
                            setUserCompanies(updated);
                          }}
                        >
                          <Select.Option value={CompanyRole.OWNER}><Tag color="gold">{t('roles.owner')}</Tag></Select.Option>
                          <Select.Option value={CompanyRole.ADMIN}><Tag color="blue">{t('roles.admin')}</Tag></Select.Option>
                          <Select.Option value={CompanyRole.MEMBER}><Tag color="green">{t('roles.member')}</Tag></Select.Option>
                          <Select.Option value={CompanyRole.VIEWER}><Tag color="default">{t('roles.viewer')}</Tag></Select.Option>
                        </Select>
                        <Button
                          danger
                          onClick={() => {
                            setUserCompanies(userCompanies.filter((_, i) => i !== index));
                          }}
                        >
                          {t('common.remove')}
                        </Button>
                      </Space>
                    ))}
                  </Space>
                </div>
              ),
            },
            {
              key: 'projects',
              label: t('users.projectMemberships'),
              children: (
                <div>
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Button
                      type="dashed"
                      icon={<PlusOutlined />}
                      onClick={() => {
                        setUserProjects([...userProjects, { projectId: '', permission: ProjectPermission.VIEWER }]);
                      }}
                      block
                    >
                      {t('projects.addProject')}
                    </Button>
                    {userProjects.map((membership, index) => (
                      <Space key={index} style={{ width: '100%' }}>
                        <Select
                          placeholder={t('users.selectProject')}
                          style={{ width: 300 }}
                          value={membership.projectId || undefined}
                          onChange={(projectId) => {
                            const updated = [...userProjects];
                            updated[index].projectId = projectId;
                            setUserProjects(updated);
                          }}
                        >
                          {projects.map((p) => (
                            <Select.Option key={p.id} value={p.id}>
                              {p.name} ({p.code})
                            </Select.Option>
                          ))}
                        </Select>
                        <Select
                          placeholder={t('members.selectPermission')}
                          style={{ width: 200 }}
                          value={membership.permission}
                          onChange={(permission) => {
                            const updated = [...userProjects];
                            updated[index].permission = permission;
                            setUserProjects(updated);
                          }}
                        >
                          <Select.Option value={ProjectPermission.OWNER}><Tag color="gold">{t('permissions.owner')}</Tag></Select.Option>
                          <Select.Option value={ProjectPermission.EDITOR}><Tag color="blue">{t('permissions.editor')}</Tag></Select.Option>
                          <Select.Option value={ProjectPermission.CONTRIBUTOR}><Tag color="green">{t('permissions.contributor')}</Tag></Select.Option>
                          <Select.Option value={ProjectPermission.VIEWER}><Tag color="default">{t('permissions.viewer')}</Tag></Select.Option>
                        </Select>
                        <Button
                          danger
                          onClick={() => {
                            setUserProjects(userProjects.filter((_, i) => i !== index));
                          }}
                        >
                          {t('common.remove')}
                        </Button>
                      </Space>
                    ))}
                  </Space>
                </div>
              ),
            },
          ]}
        />
      </Modal>
    </div>
  );
}
