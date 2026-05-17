// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, message, Popconfirm, Spin, Tag, Descriptions } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, TeamOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { companyAPI } from '../services/api';
import { Company, CompanyRole } from '../types';
import type { ColumnsType } from 'antd/es/table';

interface CompanyWithRole {
  company: Company;
  role: CompanyRole;
}

export default function CompaniesPage() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState<CompanyWithRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [viewingCompany, setViewingCompany] = useState<CompanyWithRole | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const response = await companyAPI.getAll();
      setCompanies(response.data);
    } catch (error) {
      message.error('Failed to fetch companies');
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  };

  const showModal = (company?: Company) => {
    if (company) {
      setEditingCompany(company);
      form.setFieldsValue({
        name: company.name,
        slug: company.slug,
      });
    } else {
      setEditingCompany(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
    setEditingCompany(null);
    form.resetFields();
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      if (editingCompany) {
        await companyAPI.update(editingCompany.id, values);
        message.success('Company updated successfully');
      } else {
        await companyAPI.create(values);
        message.success('Company created successfully');
      }

      setIsModalOpen(false);
      form.resetFields();
      setEditingCompany(null);
      fetchCompanies();
    } catch (error: any) {
      if (error.response?.data?.error) {
        message.error(error.response.data.error);
      } else if (error.errorFields) {
        message.error('Please fill in all required fields');
      } else {
        message.error('Failed to save company');
      }
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await companyAPI.delete(id);
      message.success('Company deleted successfully');
      fetchCompanies();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to delete company');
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

  const canEdit = (role: CompanyRole) => {
    return role === CompanyRole.OWNER || role === CompanyRole.ADMIN;
  };

  const canDelete = (role: CompanyRole) => {
    return role === CompanyRole.OWNER;
  };

  const showDetailsModal = (companyWithRole: CompanyWithRole) => {
    setViewingCompany(companyWithRole);
    setIsDetailsModalOpen(true);
  };

  const closeDetailsModal = () => {
    setIsDetailsModalOpen(false);
    setViewingCompany(null);
  };

  const columns: ColumnsType<CompanyWithRole> = [
    {
      title: 'Name',
      dataIndex: ['company', 'name'],
      key: 'name',
      render: (name: string, record) => (
        <a onClick={() => showDetailsModal(record)} style={{ cursor: 'pointer' }}>{name}</a>
      ),
    },
    {
      title: 'Slug',
      dataIndex: ['company', 'slug'],
      key: 'slug',
    },
    {
      title: 'Your Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: CompanyRole) => (
        <Tag color={getRoleColor(role)}>{getRoleText(role)}</Tag>
      ),
    },
    {
      title: 'Created',
      dataIndex: ['company', 'created_at'],
      key: 'created_at',
      render: (date: Date) => new Date(date).toLocaleDateString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 150,
      render: (_, record) => (
        <Space size="small">
          <Button
            shape="circle"
            icon={<EyeOutlined />}
            onClick={() => showDetailsModal(record)}
            title="View Details"
          />
          <Button
            shape="circle"
            icon={<TeamOutlined />}
            onClick={() => navigate(`/companies/${record.company.id}/members`)}
            disabled={!canEdit(record.role)}
            title="Members"
          />
          <Button
            type="primary"
            shape="circle"
            icon={<EditOutlined />}
            onClick={() => showModal(record.company)}
            disabled={!canEdit(record.role)}
            title="Edit"
          />
          <Popconfirm
            title="Delete company"
            description="Are you sure you want to delete this company?"
            onConfirm={() => handleDelete(record.company.id)}
            okText="Yes"
            cancelText="No"
            disabled={!canDelete(record.role)}
          >
            <Button
              type="primary"
              danger
              shape="circle"
              icon={<DeleteOutlined />}
              disabled={!canDelete(record.role)}
              title="Delete"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
          Create Company
        </Button>
      </div>

      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={companies}
          rowKey={(record) => record.company.id}
          pagination={{ pageSize: 20 }}
        />
      </Spin>

      <Modal
        title={editingCompany ? 'Edit Company' : 'Create Company'}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={handleCancel}
        okText={editingCompany ? 'Update' : 'Create'}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Company Name"
            rules={[{ required: true, message: 'Please enter company name' }]}
          >
            <Input placeholder="My Company" />
          </Form.Item>

          <Form.Item
            name="slug"
            label="Slug (URL-friendly identifier)"
            rules={[
              { required: true, message: 'Please enter slug' },
              { pattern: /^[a-z0-9-]+$/, message: 'Slug must be lowercase, numbers, and hyphens only' },
            ]}
            extra="Example: my-company"
          >
            <Input placeholder="my-company" disabled={!!editingCompany} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Company Details Modal */}
      <Modal
        title={viewingCompany?.company.name}
        open={isDetailsModalOpen}
        onCancel={closeDetailsModal}
        footer={[
          <Button key="close" onClick={closeDetailsModal}>
            Close
          </Button>,
          canEdit(viewingCompany?.role || CompanyRole.VIEWER) && (
            <Button
              key="members"
              icon={<TeamOutlined />}
              onClick={() => {
                closeDetailsModal();
                navigate(`/companies/${viewingCompany?.company.id}/members`);
              }}
            >
              Manage Members
            </Button>
          ),
        ]}
        width={700}
      >
        {viewingCompany && (
          <Descriptions column={1} bordered>
            <Descriptions.Item label="Company ID">
              {viewingCompany.company.id}
            </Descriptions.Item>
            <Descriptions.Item label="Name">
              {viewingCompany.company.name}
            </Descriptions.Item>
            <Descriptions.Item label="Slug">
              {viewingCompany.company.slug}
            </Descriptions.Item>
            <Descriptions.Item label="Your Role">
              <Tag color={getRoleColor(viewingCompany.role)}>
                {getRoleText(viewingCompany.role)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Created">
              {new Date(viewingCompany.company.created_at).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="Last Updated">
              {new Date(viewingCompany.company.updated_at).toLocaleString()}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
