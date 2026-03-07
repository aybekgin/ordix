import { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, message, Popconfirm, Spin, TreeSelect, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { projectAPI, userAPI } from '../services/api';
import { Project } from '../types';

interface User {
  id: string;
  name: string;
}

interface TableProject extends Project {
  key: string;
  children?: TableProject[];
}

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<TableProject[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchProjects();
    fetchUsers();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await projectAPI.getTree();
      const flatProjects = response.data as Project[];
      const treeProjects = buildTableTree(flatProjects);
      setProjects(treeProjects);
      // Set all projects with children as expanded by default
      const defaultExpanded = getDefaultExpandedKeys(treeProjects);
      setExpandedRowKeys(defaultExpanded);
    } catch (error) {
      message.error('Failed to fetch projects');
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const buildTableTree = (flatProjects: Project[]): TableProject[] => {
    const projectMap = new Map<string, TableProject>();

    // First pass: create all nodes
    flatProjects.forEach((project) => {
      projectMap.set(project.id, {
        ...project,
        key: project.id,
        children: [],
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
        manager_id: project.manager_id,
        parent_id: project.parent_id || undefined,
      });
    } else {
      setEditingProject(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (values: any) => {
    try {
      const submitData = {
        ...values,
        parent_id: values.parent_id || null,
      };

      if (editingProject) {
        await projectAPI.update(editingProject.id, submitData);
        message.success('Project updated successfully');
      } else {
        await projectAPI.create(submitData);
        message.success('Project created successfully');
      }
      setIsModalOpen(false);
      fetchProjects();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Operation failed');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await projectAPI.delete(id);
      message.success('Project deleted successfully');
      fetchProjects();
    } catch (error: any) {
      message.error(error.response?.data?.error || 'Failed to delete project');
    }
  };

  const getManagerName = (managerId: string) => {
    return users.find((u) => u.id === managerId)?.name || 'Unknown';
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

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text: string, record: TableProject) => (
        <a onClick={() => navigate(`/projects/${record.id}`)} style={{ cursor: 'pointer' }}>
          {text}
        </a>
      ),
    },
    {
      title: 'Code',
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
      title: 'Description',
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
      title: 'Manager',
      key: 'manager',
      width: 150,
      render: (_: any, record: TableProject) => getManagerName(record.manager_id),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      render: (_: any, record: TableProject) => (
        <Space size="small">
          <Button
            type="primary"
            shape="circle"
            icon={<EditOutlined />}
            onClick={() => showModal(record)}
            title="Edit"
          />
          <Popconfirm
            title="Delete Project"
            description="Are you sure you want to delete this project?"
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
          Add Project
        </Button>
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
              onExpandedRowsChange: setExpandedRowKeys,
              indentSize: 24,
            }}
          />
        </Spin>
      </div>

      {/* Create/Edit Modal */}
      <Modal
        title={editingProject ? 'Edit Project' : 'Add Project'}
        open={isModalOpen}
        onOk={() => form.submit()}
        onCancel={() => setIsModalOpen(false)}
        width={500}
      >
        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <Form.Item
            label="Name"
            name="name"
            rules={[{ required: true, message: 'Please enter project name' }]}
          >
            <Input placeholder="Project name" />
          </Form.Item>

          <Form.Item
            label="Code (optional, auto-generated if empty)"
            name="code"
            rules={[
              { pattern: /^[A-Z]+$/, message: 'Code must contain only uppercase letters' },
              { max: 5, message: 'Code must be no longer than 5 characters' },
            ]}
          >
            <Input
              placeholder="e.g., DSB, PM (leave empty to auto-generate from name)"
              title="Enter uppercase letters only (A-Z). Leave empty to auto-generate from project name"
            />
          </Form.Item>

          <Form.Item label="Description (optional)" name="description">
            <Input.TextArea
              placeholder="Project description"
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>

          <Form.Item
            label="Manager"
            name="manager_id"
            rules={[{ required: true, message: 'Please select manager' }]}
          >
            <Select placeholder="Select manager">
              {users.map((user) => (
                <Select.Option key={user.id} value={user.id}>
                  {user.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Parent Project (optional)" name="parent_id">
            <TreeSelect
              placeholder="Select parent project (leave empty for root)"
              allowClear
              treeData={convertToTreeSelectData(getSelectableProjects())}
              treeDefaultExpandAll
            />
          </Form.Item>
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
