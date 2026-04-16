import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, message, Popconfirm, Spin, Tabs, Select, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { userAPI, companyAPI, projectAPI } from '../services/api';
import { CompanyRole, ProjectPermission, Company, Project } from '../types';

interface User {
  id: string;
  name: string;
  email: string;
  account: string;
  primary_company_id?: string | null;
  primaryCompany?: { id: string; name: string } | null;
  primary_company_role?: string | null;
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
  const [primaryCompanyId, setPrimaryCompanyId] = useState<string | undefined>();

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
      message.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const response = await companyAPI.getAll();
      setCompanies(response.data);
    } catch (error) {
      message.error('Failed to fetch companies');
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await projectAPI.getTree();
      setProjects(response.data);
    } catch (error) {
      message.error('Failed to fetch projects');
    }
  };

  const showModal = async (user?: User) => {
    if (user) {
      setEditingUser(user);
      form.setFieldsValue(user);
      setPrimaryCompanyId(user.primary_company_id || undefined);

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
        message.error('Failed to load user memberships');
        setUserCompanies([]);
        setUserProjects([]);
      }
    } else {
      setEditingUser(null);
      form.resetFields();
      setUserCompanies([]);
      setUserProjects([]);
      setPrimaryCompanyId(undefined);
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        primary_company_id: primaryCompanyId,
      };

      let userId: string;

      if (editingUser) {
        await userAPI.update(editingUser.id, submitData);
        userId = editingUser.id;
        message.success('User updated successfully');
      } else {
        const response = await userAPI.create(submitData);
        userId = response.data.user.id;
        message.success('User created successfully');
      }

      // Save company and project memberships
      try {
        await Promise.all([
          userAPI.updateCompanyMemberships(userId, userCompanies),
          userAPI.updateProjectMemberships(userId, userProjects),
        ]);
      } catch (error) {
        message.warning('User saved, but failed to update some memberships');
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Operation failed');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await userAPI.delete(id);
      message.success('User deleted successfully');
      fetchUsers();
    } catch (error) {
      message.error('Failed to delete user');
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
      case 'OWNER':
        return 'Owner';
      case 'ADMIN':
        return 'Admin';
      case 'MEMBER':
        return 'Member';
      case 'VIEWER':
        return 'Viewer';
      default:
        return role;
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (name: string, record: User) => (
        <a onClick={() => navigate(`/users/${record.id}/profile`)}>{name}</a>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      width: 250,
    },
    {
      title: 'Account',
      dataIndex: 'account',
      key: 'account',
      width: 150,
    },
    {
      title: 'Primary Company',
      key: 'primary_company',
      width: 200,
      render: (_: any, record: User) => record.primaryCompany?.name || '-',
    },
    {
      title: 'Role',
      key: 'role',
      width: 120,
      render: (_: any, record: User) =>
        record.primary_company_role ? (
          <Tag color={getRoleColor(record.primary_company_role)}>
            {getRoleText(record.primary_company_role)}
          </Tag>
        ) : (
          '-'
        ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      render: (_: any, record: User) => (
        <Space size="small">
          <Button
            type="primary"
            shape="circle"
            icon={<EditOutlined />}
            onClick={() => showModal(record)}
            title="Edit"
          />
          <Popconfirm
            title="Delete User"
            description="Are you sure you want to delete this user?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button type="primary" danger shape="circle" icon={<DeleteOutlined />} title="Delete" />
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
          Add User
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
        title={editingUser ? 'Edit User' : 'Add User'}
        open={isModalOpen}
        onOk={() => form.submit()}
        onCancel={() => setIsModalOpen(false)}
        width={800}
      >
        <Tabs
          defaultActiveKey="basic"
          items={[
            {
              key: 'basic',
              label: 'Basic Info',
              children: (
                <Form form={form} onFinish={handleSubmit} layout="vertical">
                  <Form.Item
                    label="Name"
                    name="name"
                    rules={[{ required: true, message: 'Please enter user name' }]}
                  >
                    <Input placeholder="User name" />
                  </Form.Item>
                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[{ required: true, type: 'email', message: 'Please enter a valid email' }]}
                  >
                    <Input placeholder="email@example.com" />
                  </Form.Item>
                  <Form.Item
                    label="Account"
                    name="account"
                    rules={[{ required: true, message: 'Please enter account name' }]}
                  >
                    <Input placeholder="Account name" />
                  </Form.Item>

                  <Form.Item label="Primary Company">
                    <Select
                      placeholder="Select primary company"
                      value={primaryCompanyId}
                      onChange={setPrimaryCompanyId}
                      allowClear
                    >
                      {companies.map((c) => (
                        <Select.Option key={c.company.id} value={c.company.id}>
                          {c.company.name}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Form>
              ),
            },
            {
              key: 'companies',
              label: 'Company Memberships',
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
                      Add Company
                    </Button>
                    {userCompanies.map((membership, index) => (
                      <Space key={index} style={{ width: '100%' }}>
                        <Select
                          placeholder="Select company"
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
                          placeholder="Select role"
                          style={{ width: 200 }}
                          value={membership.role}
                          onChange={(role) => {
                            const updated = [...userCompanies];
                            updated[index].role = role;
                            setUserCompanies(updated);
                          }}
                        >
                          <Select.Option value={CompanyRole.OWNER}>
                            <Tag color="gold">Owner</Tag>
                          </Select.Option>
                          <Select.Option value={CompanyRole.ADMIN}>
                            <Tag color="blue">Admin</Tag>
                          </Select.Option>
                          <Select.Option value={CompanyRole.MEMBER}>
                            <Tag color="green">Member</Tag>
                          </Select.Option>
                          <Select.Option value={CompanyRole.VIEWER}>
                            <Tag color="default">Viewer</Tag>
                          </Select.Option>
                        </Select>
                        <Button
                          danger
                          onClick={() => {
                            setUserCompanies(userCompanies.filter((_, i) => i !== index));
                          }}
                        >
                          Remove
                        </Button>
                      </Space>
                    ))}
                  </Space>
                </div>
              ),
            },
            {
              key: 'projects',
              label: 'Project Memberships',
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
                      Add Project
                    </Button>
                    {userProjects.map((membership, index) => (
                      <Space key={index} style={{ width: '100%' }}>
                        <Select
                          placeholder="Select project"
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
                          placeholder="Select permission"
                          style={{ width: 200 }}
                          value={membership.permission}
                          onChange={(permission) => {
                            const updated = [...userProjects];
                            updated[index].permission = permission;
                            setUserProjects(updated);
                          }}
                        >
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
                        <Button
                          danger
                          onClick={() => {
                            setUserProjects(userProjects.filter((_, i) => i !== index));
                          }}
                        >
                          Remove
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
