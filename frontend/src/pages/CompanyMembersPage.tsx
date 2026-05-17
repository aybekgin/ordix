// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Select, Space, message, Popconfirm, Spin, Tag, Card } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { companyAPI, userAPI } from '../services/api';
import { Company, CompanyRole, User } from '../types';
import type { ColumnsType } from 'antd/es/table';

interface CompanyMember {
  user: User;
  role: CompanyRole;
  joinedAt: Date;
}

export default function CompanyMembersPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const navigate = useNavigate();
  const [company, setCompany] = useState<Company | null>(null);
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<CompanyMember | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    if (companyId) {
      fetchCompany();
      fetchMembers();
      fetchAllUsers();
    }
  }, [companyId]);

  const fetchCompany = async () => {
    try {
      const response = await companyAPI.getById(companyId!);
      setCompany(response.data);
    } catch (error) {
      message.error('Failed to fetch company');
    }
  };

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const response = await companyAPI.getMembers(companyId!);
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

  const showModal = (member?: CompanyMember) => {
    if (member) {
      setEditingMember(member);
      form.setFieldsValue({
        userId: member.user.id,
        role: member.role,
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
        // Update role
        await companyAPI.updateMemberRole(companyId!, editingMember.user.id, values.role);
        message.success('Member role updated successfully');
      } else {
        // Add new member
        await companyAPI.addMember(companyId!, {
          userId: values.userId,
          role: values.role,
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
      await companyAPI.removeMember(companyId!, userId);
      message.success('Member removed successfully');
      fetchMembers();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to remove member');
    }
  };

  const getRoleColor = (role: CompanyRole) => {
    switch (role) {
      case CompanyRole.OWNER:
        return 'gold';
      case CompanyRole.ADMIN:
        return 'blue';
      case CompanyRole.MEMBER:
        return 'green';
      case CompanyRole.VIEWER:
        return 'default';
      default:
        return 'default';
    }
  };

  const getRoleText = (role: CompanyRole) => {
    switch (role) {
      case CompanyRole.OWNER:
        return 'Owner';
      case CompanyRole.ADMIN:
        return 'Admin';
      case CompanyRole.MEMBER:
        return 'Member';
      case CompanyRole.VIEWER:
        return 'Viewer';
      default:
        return role;
    }
  };

  const getAvailableUsers = () => {
    const memberUserIds = new Set(members.map((m) => m.user.id));
    return allUsers.filter((user) => !memberUserIds.has(user.id));
  };

  const columns: ColumnsType<CompanyMember> = [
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
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: CompanyRole) => (
        <Tag color={getRoleColor(role)}>{getRoleText(role)}</Tag>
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
            title="Change Role"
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
        {company && (
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 500, color: '#262626' }}>
            {company.name}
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
        title={editingMember ? 'Change Member Role' : 'Add Member'}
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
            name="role"
            label="Role"
            rules={[{ required: true, message: 'Please select a role' }]}
          >
            <Select placeholder="Select role">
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
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
