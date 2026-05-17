// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useEffect } from 'react';
import { message, Spin, Button } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { sprintAPI } from '../services/api';
import { SprintRelease, SprintIssue, Issue, ProjectPermission } from '../types';
import { IssueTableContainer } from '../components';

/**
 * Transform SprintIssue data to Issue format with snapshot update
 * Show only the snapshot from sprint (immutable, release moment)
 */
const transformSprintIssues = (sprintIssues: SprintIssue[]): Issue[] => {
  return sprintIssues.map((si) => {
    const issue = si.issue!;

    // Build single update from snapshot fields (if exists)
    const updates =
      si.snapshot_comment || si.snapshot_status_type
        ? [
            {
              id: si.id, // Use sprint_issue id as update id
              date: si.snapshot_created_at
                ? new Date(si.snapshot_created_at).toLocaleDateString('ru-RU')
                : '',
              comment: si.snapshot_comment || '',
              statusType: si.snapshot_status_type || null,
              originalComment: si.snapshot_comment || '',
              createdAt: si.snapshot_created_at || '',
              responsibles:
                si.snapshotResponsibles?.map((r) => ({
                  id: r.user_id,
                  name: r.name,
                  account: r.account,
                })) || [],
              due_date: si.snapshot_due_date || null,
              author: si.snapshot_author_name
                ? { id: si.snapshot_author_id || '', name: si.snapshot_author_name }
                : undefined,
            },
          ]
        : [];

    return {
      id: issue.id,
      number: issue.number,
      question: issue.question || '',
      due_date: issue.due_date,
      parent_id: issue.parent_id,
      is_in_sprint: false, // Don't show sprint badge in release view
      isInSprint: false,
      responsibles: issue.responsibles || [],
      projectLinks: issue.projectLinks || [],
      updates,
    } as Issue;
  });
};

export default function SprintDetailsPage() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { sprintId } = useParams<{ sprintId: string }>();
  const [loading, setLoading] = useState(false);
  const [sprint, setSprint] = useState<SprintRelease | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);

  useEffect(() => {
    if (sprintId) {
      fetchSprintData();
    }
  }, [sprintId]);

  const fetchSprintData = async () => {
    if (!sprintId) return;

    setLoading(true);
    try {
      // Fetch sprint details
      const sprintResponse = await sprintAPI.getById(sprintId);
      const sprintData = sprintResponse.data.sprint;
      setSprint(sprintData);

      // Fetch sprint issues
      const issuesResponse = await sprintAPI.getIssues(sprintId);
      const sprintIssues: SprintIssue[] = issuesResponse.data.sprintIssues || [];

      // Transform to Issue format
      const transformedIssues = transformSprintIssues(sprintIssues);
      setIssues(transformedIssues);
    } catch (error: any) {
      message.error(error.response?.data?.error || t('sprintDetails.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!sprint) {
    return (
      <div style={{ padding: '24px' }}>
        <p>{t('sprintDetails.notFound')}</p>
        <Button onClick={() => navigate(-1)}>{t('common.back')}</Button>
      </div>
    );
  }

  const projectCode = sprint.project?.code || 'UNKNOWN';
  const projectId = sprint.project_id;
  const projectName = sprint.project?.name || 'Unknown Project';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: '#fff' }}>
      {/* Header */}
      <div style={{ padding: '24px', borderBottom: '1px solid #e8e8e8' }}>
        <div style={{ marginBottom: '16px' }}>
          <Button onClick={() => navigate(`/projects/${projectId}/sprints`)}>
            ← {t('sprintDetails.backToList')}
          </Button>
        </div>
        <p style={{ color: '#595959', fontSize: '14px', marginTop: '0', marginBottom: '8px' }}>
          <strong>{t('sprintDetails.name')}:</strong> {sprint.name || t('sprintDetails.sprintRelease')}
        </p>
        {sprint.goal && (
          <p style={{ color: '#595959', fontSize: '14px', marginTop: '0', marginBottom: '8px' }}>
            <strong>{t('sprints.goal')}:</strong> {sprint.goal}
          </p>
        )}
        <p style={{ color: '#595959', fontSize: '13px', marginTop: '8px', marginBottom: 0 }}>
          {t('sprints.releaseDate')}: {new Date(sprint.release_date).toLocaleString(i18n.language === 'kk' ? 'kk-KZ' : 'ru-RU')}
        </p>
      </div>

      {/* Issue Table Container - read-only mode */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <IssueTableContainer
          issues={issues}
          projectCode={projectCode}
          projectId={projectId}
          projectName={projectName}
          projectParentId={null}
          projectCompanyId={sprint.company_id}
          projectPath={[{ id: projectId, name: projectName }]}
          projectColumns={[]}
          hiddenColumns={new Set()}
          userPermission={ProjectPermission.VIEWER}
          setHiddenColumns={() => {}}
          setIssues={() => {}}
          readOnly={true}
        />
      </div>
    </div>
  );
}
