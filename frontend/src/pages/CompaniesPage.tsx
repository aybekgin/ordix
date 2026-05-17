// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, message, Popconfirm, Spin, Tag, Descriptions } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, TeamOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { companyAPI } from '../services/api';
import { Company, CompanyRole } from '../types';
import type { ColumnsType } from 'antd/es/table';

interface CompanyWithRole {
  company: Company;
  role: CompanyRole;
}

export default function CompaniesPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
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
      message.error(t('companies.fetchFailed'));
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
        message.success(t('companies.updated'));
      } else {
        await companyAPI.create(values);
        message.success(t('companies.created'));
      }

      setIsModalOpen(false);
      form.resetFields();
      setEditingCompany(null);
      fetchCompanies();
    } catch (error: any) {
      if (error.response?.data?.error) {
        message.error(error.response.data.error);
      } else if (error.errorFields) {
        message.error(t('companies.fillRequired'));
      } else {
        message.error(t('companies.saveFailed'));
      }
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await companyAPI.delete(id);
      message.success(t('companies.deleted'));
      fetchCompanies();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('companies.deleteFailed'));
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
        return t('roles.owner');
      case CompanyRole.ADMIN:
        return t('roles.admin');
      case CompanyRole.MEMBER:
        return t('roles.member');
      case CompanyRole.VIEWER:
        return t('roles.viewer');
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
      title: t('common.name'),
      dataIndex: ['company', 'name'],
      key: 'name',
      render: (name: string, record) => (
        <a onClick={() => showDetailsModal(record)} style={{ cursor: 'pointer' }}>{name}</a>
      ),
    },
    {
      title: t('companies.slug'),
      dataIndex: ['company', 'slug'],
      key: 'slug',
    },
    {
      title: t('companies.yourRole'),
      dataIndex: 'role',
      key: 'role',
      render: (role: CompanyRole) => (
        <Tag color={getRoleColor(role)}>{getRoleText(role)}</Tag>
      ),
    },
    {
      title: t('common.createdAt'),
      dataIndex: ['company', 'created_at'],
      key: 'created_at',
      render: (date: Date) => new Date(date).toLocaleDateString(),
    },
    {
      title: t('common.actions'),
      key: 'actions',
      width: 150,
      render: (_, record) => (
        <Space size="small">
          <Button
            shape="circle"
            icon={<EyeOutlined />}
            onClick={() => showDetailsModal(record)}
            title={t('companies.viewDetails')}
          />
          <Button
            shape="circle"
            icon={<TeamOutlined />}
            onClick={() => navigate(`/companies/${record.company.id}/members`)}
            disabled={!canEdit(record.role)}
            title={t('companies.members')}
          />
          <Button
            type="primary"
            shape="circle"
            icon={<EditOutlined />}
            onClick={() => showModal(record.company)}
            disabled={!canEdit(record.role)}
            title={t('common.edit')}
          />
          <Popconfirm
            title={t('companies.deleteConfirmTitle')}
            description={t('companies.deleteConfirmDesc')}
            onConfirm={() => handleDelete(record.company.id)}
            okText={t('common.yes')}
            cancelText={t('common.no')}
            disabled={!canDelete(record.role)}
          >
            <Button
              type="primary"
              danger
              shape="circle"
              icon={<DeleteOutlined />}
              disabled={!canDelete(record.role)}
              title={t('common.delete')}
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
          {t('companies.createCompany')}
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
        title={editingCompany ? t('companies.editCompany') : t('companies.createCompany')}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={handleCancel}
        okText={editingCompany ? t('companies.update') : t('common.create')}
        cancelText={t('common.cancel')}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label={t('companies.companyName')}
            rules={[{ required: true, message: t('companies.companyNameRequired') }]}
          >
            <Input placeholder={t('companies.companyNamePlaceholder')} />
          </Form.Item>

          <Form.Item
            name="slug"
            label={t('companies.slugLabel')}
            rules={[
              { required: true, message: t('companies.slugRequired') },
              { pattern: /^[a-z0-9-]+$/, message: t('companies.slugPattern') },
            ]}
            extra={t('companies.slugExample')}
          >
            <Input placeholder="my-company" disabled={!!editingCompany} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={viewingCompany?.company.name}
        open={isDetailsModalOpen}
        onCancel={closeDetailsModal}
        footer={[
          <Button key="close" onClick={closeDetailsModal}>
            {t('common.close')}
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
              {t('companies.manageMembers')}
            </Button>
          ),
        ]}
        width={700}
      >
        {viewingCompany && (
          <Descriptions column={1} bordered>
            <Descriptions.Item label={t('companies.companyId')}>
              {viewingCompany.company.id}
            </Descriptions.Item>
            <Descriptions.Item label={t('common.name')}>
              {viewingCompany.company.name}
            </Descriptions.Item>
            <Descriptions.Item label={t('companies.slug')}>
              {viewingCompany.company.slug}
            </Descriptions.Item>
            <Descriptions.Item label={t('companies.yourRole')}>
              <Tag color={getRoleColor(viewingCompany.role)}>
                {getRoleText(viewingCompany.role)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label={t('common.createdAt')}>
              {new Date(viewingCompany.company.created_at).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label={t('companies.lastUpdated')}>
              {new Date(viewingCompany.company.updated_at).toLocaleString()}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}
