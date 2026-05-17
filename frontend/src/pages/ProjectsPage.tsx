// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, message, Popconfirm, Spin, TreeSelect, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, TeamOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projectAPI, userAPI, companyAPI } from '../services/api';
import { Project, Company } from '../types';

interface User {
  id: string;
  name: string;
}

interface CompanyWithRole {
  company: Company;
  role: string;
}

interface UserPermissions {
  companyRole?: string;
  projectPermission?: string;
  canEdit: boolean;
  canDelete: boolean;
  canManageMembers: boolean;
}

interface TableProject extends Project {
  key: string;
  children?: TableProject[];
  userPermissions?: UserPermissions;
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [projects, setProjects] = useState<TableProject[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [companies, setCompanies] = useState<CompanyWithRole[]>([]);
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchCompanies();
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [selectedCompanyIds]);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await projectAPI.getTree(selectedCompanyIds.length > 0 ? selectedCompanyIds : undefined);
      const flatProjects = response.data as Project[];
      const treeProjects = buildTableTree(flatProjects);
      setProjects(treeProjects);
      // Set all projects with children as expanded by default
      const defaultExpanded = getDefaultExpandedKeys(treeProjects);
      setExpandedRowKeys(defaultExpanded);
    } catch (error) {
      message.error(t('projects.fetchFailed'));
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      const response = await companyAPI.getAll();
      setCompanies(response.data);
      // Select all companies by default
      setSelectedCompanyIds(response.data.map((c: CompanyWithRole) => c.company.id));
    } catch (error) {
      message.error(t('companies.fetchFailed'));
    }
  };

  const buildTableTree = (flatProjects: any[]): TableProject[] => {
    const projectMap = new Map<string, TableProject>();

    // First pass: create all nodes (preserve userPermissions from backend)
    flatProjects.forEach((project) => {
      projectMap.set(project.id, {
        ...project,
        key: project.id,
        children: [],
        userPermissions: project.userPermissions, // Keep permissions from backend
      });
    });

    const roots: TableProject[] = [];

    // Second pass: build hierarchy
    flatProjects.forEach((project) => {
      const node = projectMap.get(project.id)!;
      if (project.parent_id) {
        const parent = projectMap.get(project.parent_id);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(node);
        }
      } else {
        roots.push(node);
      }
    });

    // Sort all levels
    const sortNodes = (nodes: TableProject[]) => {
      nodes.sort((a, b) => a.name.localeCompare(b.name));
      nodes.forEach((node) => {
        if (node.children) sortNodes(node.children);
      });
    };
    sortNodes(roots);

    return roots;
  };

  const fetchUsers = async () => {
    try {
      const response = await userAPI.getAll();
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to fetch users');
    }
  };

  const showModal = (project?: Project) => {
    if (project) {
      setEditingProject(project);
      form.setFieldsValue({
        name: project.name,
        code: project.code,
        description: project.description || undefined,
        parent_id: project.parent_id || undefined,
        company_id: project.company_id || undefined,
      });
    } else {
      setEditingProject(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  // Get parent project's company_id for displaying in form
  const getParentProject = (parentId: string | undefined) => {
    if (!parentId) return null;
    const allProjects = flattenProjects(projects);
    return allProjects.find((p) => p.id === parentId);
  };

  const selectedParentId = Form.useWatch('parent_id', form);
  const parentProject = getParentProject(selectedParentId);

  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        parent_id: values.parent_id || null,
      };

      if (editingProject) {
        await projectAPI.update(editingProject.id, submitData);
        message.success(t('projects.updated'));
      } else {
        await projectAPI.create(submitData);
        message.success(t('projects.created'));
      }
      setIsModalOpen(false);
      fetchProjects();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('projects.opFailed'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await projectAPI.delete(id);
      message.success(t('projects.deleted'));
      fetchProjects();
    } catch (error: any) {
      message.error(error.response?.data?.error || t('projects.deleteFailed'));
    }
  };

  // Build tree data for parent_id selector (exclude current project and descendants)
  const getSelectableProjects = () => {
    const allProjects = flattenProjects(projects);
    if (!editingProject) return allProjects.filter((p) => !p.parent_id);

    const descendants = new Set<string>();
    const collectDescendants = (projectId: string) => {
      descendants.add(projectId);
      allProjects
        .filter((p) => p.parent_id === projectId)
        .forEach((child) => collectDescendants(child.id));
    };
    collectDescendants(editingProject.id);

    return allProjects.filter(
      (p) => !descendants.has(p.id) && p.id !== editingProject.id
    );
  };

  const flattenProjects = (projects: TableProject[]): Project[] => {
    return projects.reduce((acc: Project[], project) => {
      const { children, key, ...rest } = project;
      acc.push(rest);
      if (children) {
        acc.push(...flattenProjects(children));
      }
      return acc;
    }, []);
  };

  const getDefaultExpandedKeys = (projects: TableProject[]): string[] => {
    const keys: string[] = [];
    const collect = (items: TableProject[]) => {
      items.forEach((item) => {
        if (item.children && item.children.length > 0) {
          keys.push(item.key);
          collect(item.children);
        }
      });
    };
    collect(projects);
    return keys;
  };

  const getCompanyName = (companyId: string | null | undefined) => {
    if (!companyId) return '-';
    return companies.find((c) => c.company.id === companyId)?.company.name || t('common.none');
  };

  const columns = [
    {
      title: t('common.name'),
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text: string, record: TableProject) => (
        <a onClick={() => navigate(`/projects/${record.code}`)} style={{ cursor: 'pointer' }}>
          {text}
        </a>
      ),
    },
    {
      title: t('projects.code'),
      dataIndex: 'code',
      key: 'code',
      width: 100,
      render: (text: string) => (
        <span style={{ fontWeight: 600, color: '#667eea', fontSize: '14px' }}>
          {text}
        </span>
      ),
    },
    {
      title: t('projects.company'),
      key: 'company',
      width: 150,
      render: (_: any, record: TableProject) => getCompanyName(record.company_id),
    },
    {
      title: t('common.description'),
      dataIndex: 'description',
      key: 'description',
      width: 300,
      render: (text: string) => {
        if (!text) return '-';
        return text.length > 60 ? (
          <Tooltip title={text}>
            {text.substring(0, 60)}...
          </Tooltip>
        ) : (
          text
        );
      },
    },
    {
      title: t('projects.owner'),
      key: 'owner',
      width: 150,
      render: (_: any, record: TableProject) => record.owner_name || '-',
    },
    {
      title: t('common.actions'),
      key: 'actions',
      width: 150,
      render: (_: any, record: TableProject) => {
        const permissions = record.userPermissions;
        const canManageMembers = permissions?.canManageMembers ?? false;
        const canEdit = permissions?.canEdit ?? false;
        const canDelete = permissions?.canDelete ?? false;

        return (
          <Space size="small">
            <Button
              shape="circle"
              icon={<TeamOutlined />}
              onClick={() => navigate(`/projects/${record.code}/members`)}
              disabled={!canManageMembers}
              title={canManageMembers ? t('projects.members') : t('projects.noPermMembers')}
            />
            <Button
              type="primary"
              shape="circle"
              icon={<EditOutlined />}
              onClick={() => showModal(record)}
              disabled={!canEdit}
              title={canEdit ? t('common.edit') : t('projects.noPermEdit')}
            />
            <Popconfirm
              title={t('projects.deleteTitle')}
              description={t('projects.deleteConfirm')}
              onConfirm={() => handleDelete(record.id)}
              okText={t('common.yes')}
              cancelText={t('common.no')}
              disabled={!canDelete}
            >
              <Button
                type="primary"
                danger
                shape="circle"
                icon={<DeleteOutlined />}
                disabled={!canDelete}
                title={canDelete ? t('common.delete') : t('projects.noPermDelete')}
              />
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100%', padding: '24px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
          {t('projects.addProject')}
        </Button>
        <Select
          mode="multiple"
          placeholder={t('projects.filterCompanies')}
          style={{ minWidth: 300, flex: 1 }}
          value={selectedCompanyIds}
          onChange={setSelectedCompanyIds}
          allowClear
          maxTagCount="responsive"
        >
          {companies.map((c) => (
            <Select.Option key={c.company.id} value={c.company.id}>
              {c.company.name}
            </Select.Option>
          ))}
        </Select>
      </div>

      {/* Table with tree structure */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <Spin spinning={loading}>
          <Table
            columns={columns}
            dataSource={projects}
            loading={loading}
            rowKey="key"
            pagination={{ pageSize: 50 }}
            style={{ width: '100%' }}
            scroll={{ x: true }}
            size="middle"
            expandable={{
              expandedRowKeys: expandedRowKeys,
              onExpandedRowsChange: (keys) => setExpandedRowKeys(keys as string[]),
              indentSize: 24,
            }}
          />
        </Spin>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        title={editingProject ? t('projects.editProject') : t('projects.addProject')}
        open={isModalOpen}
        onOk={() => form.submit()}
        onCancel={() => setIsModalOpen(false)}
        okText={t('common.ok')}
        cancelText={t('common.cancel')}
        width={500}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label={t('common.name')}
            name="name"
            rules={[{ required: true, message: t('projects.nameRequired') }]}
          >
            <Input placeholder={t('projects.namePlaceholder')} />
          </Form.Item>

          <Form.Item
            label={t('projects.codeLabel')}
            name="code"
            rules={[
              { pattern: /^[A-Z]+$/, message: t('projects.codeUppercase') },
              { max: 5, message: t('projects.codeMax') },
            ]}
          >
            <Input
              placeholder={t('projects.codePlaceholder')}
              title={t('projects.codeTitle')}
            />
          </Form.Item>

          <Form.Item label={t('projects.descLabel')} name="description">
            <Input.TextArea
              placeholder={t('projects.descPlaceholder')}
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>

          <Form.Item label={t('projects.parentLabel')} name="parent_id">
            <TreeSelect
              placeholder={t('projects.parentPlaceholder')}
              allowClear
              treeData={convertToTreeSelectData(getSelectableProjects())}
              treeDefaultExpandAll
            />
          </Form.Item>

          {parentProject ? (
            <Form.Item label={t('projects.companyInherited')}>
              <Input
                value={companies.find((c) => c.company.id === parentProject.company_id)?.company.name || t('common.none')}
                disabled
              />
            </Form.Item>
          ) : (
            <Form.Item
              label={t('projects.company')}
              name="company_id"
              rules={[{ required: !editingProject?.parent_id, message: t('projects.companyRequired') }]}
            >
              <Select placeholder={t('projects.companyPlaceholder')}>
                {companies.map((c) => (
                  <Select.Option key={c.company.id} value={c.company.id}>
                    {c.company.name}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
}

// Helper function to convert projects to tree select format
function convertToTreeSelectData(projects: Project[]): any[] {
  const treeMap = new Map<string, any>();
  const roots: any[] = [];

  projects.forEach((project) => {
    const node = {
      title: project.name,
      value: project.id,
      children: [],
    };
    treeMap.set(project.id, node);
  });

  projects.forEach((project) => {
    const node = treeMap.get(project.id)!;
    if (project.parent_id) {
      const parent = treeMap.get(project.parent_id);
      if (parent) {
        parent.children.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  const sortNodes = (nodes: any[]) => {
    nodes.sort((a, b) => a.title.localeCompare(b.title));
    nodes.forEach((node) => {
      if (node.children) sortNodes(node.children);
    });
  };
  sortNodes(roots);

  return roots;
}
