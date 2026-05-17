// SPDX-License-Identifier: AGPL-3.0-only

import React, { useState, useEffect } from 'react';
import { Tree, Button, Space, Input, App as AntApp, Modal, DatePicker, Tag, Tooltip, Spin } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, ArrowRightOutlined, PlusCircleOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { issueAPI } from '../services/api';
import type { DataNode as AntdDataNode } from 'antd/es/tree';

type DataNode = AntdDataNode & { data?: unknown };

interface HierarchicalIssue {
  id: string;
  name: string;
  due_date?: string;
  parent_id?: string | null;
  children?: HierarchicalIssue[];
}

interface IssueHierarchyProps {
  projectId: string;
  onIssueSelect?: (issueId: string) => void;
  onIssueCreate?: (issue: HierarchicalIssue) => void;
  onRefresh?: () => void;
  showOnlyRoot?: boolean; // если true, показывает только корневые задачи
}

export default function IssueHierarchy({
  projectId,
  onIssueSelect,
  onIssueCreate,
  onRefresh,
  showOnlyRoot = false
}: IssueHierarchyProps) {
  const { message } = AntApp.useApp();
  const { t } = useTranslation();
  const [treeData, setTreeData] = useState<DataNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [newIssueName, setNewIssueName] = useState('');
  const [newIssueParentId, setNewIssueParentId] = useState<string | null>(null);
  const [newIssueDueDate, setNewIssueDueDate] = useState<Dayjs | null>(dayjs().add(1, 'day'));
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    loadIssueHierarchy();
  }, [projectId]);

  const loadIssueHierarchy = async () => {
    try {
      setLoading(true);
      const response = await issueAPI.getRootByProject(projectId);
      const issues = response.data;

      // Загружаем иерархию для каждой задачи
      const treeNodes = await Promise.all(
        issues.map((issue: HierarchicalIssue) => buildTreeNode(issue))
      );
      setTreeData(treeNodes);
      setExpandedKeys(treeNodes.map((node) => node.key));
    } catch (error) {
      console.error('Failed to load issue hierarchy:', error);
      message.error(t('hierarchy.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const buildTreeNode = async (issue: HierarchicalIssue): Promise<DataNode> => {
    const children = await loadChildrenIssues(issue.id);

    return {
      key: issue.id,
      title: (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            width: '100%',
            paddingRight: 8,
          }}
          onMouseEnter={() => setSelectedNodeId(issue.id)}
          onMouseLeave={() => setSelectedNodeId(null)}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
            <span>{issue.name}</span>
            {issue.due_date && (
              <Tag color="blue">{dayjs(issue.due_date).format('DD.MM.YY')}</Tag>
            )}
          </div>
          {selectedNodeId === issue.id && (
            <Space size="small" onClick={(e) => e.stopPropagation()}>
              <Tooltip title={t('hierarchy.addSubIssue')}>
                <Button
                  type="text"
                  size="small"
                  icon={<PlusCircleOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    setNewIssueParentId(issue.id);
                    setShowAddModal(true);
                  }}
                />
              </Tooltip>
              <Tooltip title={t('common.delete')}>
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteIssue(issue.id);
                  }}
                />
              </Tooltip>
            </Space>
          )}
        </div>
      ),
      children: children.length > 0 ? children : undefined,
      data: issue,
    };
  };

  const loadChildrenIssues = async (parentId: string): Promise<DataNode[]> => {
    try {
      const response = await issueAPI.getChildren(parentId);
      const children = response.data;
      const childNodes = await Promise.all(
        children.map((child: HierarchicalIssue) => buildTreeNode(child))
      );
      return childNodes;
    } catch (error) {
      console.error('Failed to load children issues:', error);
      return [];
    }
  };

  const handleAddIssue = async () => {
    if (!newIssueName.trim()) {
      message.error(t('hierarchy.nameRequired'));
      return;
    }

    if (!newIssueDueDate) {
      message.error(t('subIssue.dueRequired'));
      return;
    }

    try {
      const response = await issueAPI.create({
        project_id: projectId,
        name: newIssueName,
        due_date: newIssueDueDate.format('YYYY-MM-DD'),
        parent_id: newIssueParentId,
      });

      const newIssue = response.data.issue;
      setNewIssueName('');
      setNewIssueParentId(null);
      setNewIssueDueDate(dayjs().add(1, 'day'));
      setShowAddModal(false);
      message.success(t('hierarchy.created'));

      // Перезагружаем иерархию
      await loadIssueHierarchy();

      if (onIssueCreate) {
        onIssueCreate(newIssue);
      }

      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to create issue:', error);
      message.error(t('hierarchy.createFailed'));
    }
  };

  const handleDeleteIssue = async (issueId: string) => {
    Modal.confirm({
      title: t('hierarchy.deleteTitle'),
      content: t('hierarchy.deleteConfirm'),
      okText: t('common.delete'),
      cancelText: t('common.cancel'),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await issueAPI.delete(issueId);
          message.success(t('hierarchy.deleted'));
          await loadIssueHierarchy();

          if (onRefresh) {
            onRefresh();
          }
        } catch (error) {
          console.error('Failed to delete issue:', error);
          message.error(t('hierarchy.deleteFailed'));
        }
      },
    });
  };

  const handleSelectIssue = (selectedKeys: readonly React.Key[]) => {
    if (selectedKeys.length > 0 && onIssueSelect) {
      onIssueSelect(selectedKeys[0] as string);
    }
  };

  return (
    <div style={{ padding: '16px' }}>
      <Space style={{ marginBottom: 16 }}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setShowAddModal(true);
            setNewIssueParentId(null);
          }}
        >
          {t('hierarchy.addTopLevel')}
        </Button>
      </Space>

      <Spin spinning={loading}>
        {(() => {
          const TreeAny = Tree as any;
          return (
            <TreeAny
              treeData={treeData}
              expandedKeys={expandedKeys}
              onExpandedKeysChange={(keys: React.Key[]) => setExpandedKeys([...keys])}
              onSelect={(keys: React.Key[]) => handleSelectIssue(keys)}
              selectable
              style={{ marginBottom: 16 }}
            />
          );
        })()}
      </Spin>

      <Modal
        title={
          newIssueParentId
            ? t('hierarchy.createSubIssue')
            : t('hierarchy.createTopLevel')
        }
        open={showAddModal}
        onOk={handleAddIssue}
        onCancel={() => {
          setShowAddModal(false);
          setNewIssueName('');
          setNewIssueParentId(null);
          setNewIssueDueDate(dayjs().add(1, 'day'));
        }}
        okText={t('common.create')}
        cancelText={t('common.cancel')}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
              {t('hierarchy.nameLabel')}:
            </label>
            <Input
              placeholder={t('hierarchy.namePlaceholder')}
              value={newIssueName}
              onChange={(e) => setNewIssueName(e.target.value)}
              autoFocus
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
              {t('subIssue.dueLabel')}:
            </label>
            <DatePicker
              value={newIssueDueDate}
              onChange={setNewIssueDueDate}
              format="YYYY-MM-DD"
              style={{ width: '100%' }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
