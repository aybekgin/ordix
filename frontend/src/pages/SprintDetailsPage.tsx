import { useState, useEffect } from 'react';
import { message, Spin, Button } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { sprintAPI } from '../services/api';
import { SprintRelease, SprintIssue, Issue } from '../types';
import { IssueTableContainer } from '../components';

/**
 * Transform SprintIssue data to Issue format with snapshot update
 * Show only the lastUpdate from sprint snapshot (release moment)
 */
const transformSprintIssues = (sprintIssues: SprintIssue[]): Issue[] => {
  return sprintIssues.map((si) => {
    const issue = si.issue!;
    const lastUpdate = si.lastUpdate;

    // Build single update from snapshot (if exists)
    const updates = lastUpdate
      ? [
          {
            id: lastUpdate.id,
            date: new Date(lastUpdate.created_at).toLocaleDateString('ru-RU'),
            comment: lastUpdate.comment,
            statusType: lastUpdate.status_type,
            originalComment: lastUpdate.comment,
            createdAt: lastUpdate.created_at,
            responsibles:
              lastUpdate.responsibles?.map((r) => ({
                id: r.user.id,
                name: r.user.name,
                account: r.user.account,
              })) || [],
            due_date: lastUpdate.due_date || null,
            author: lastUpdate.author,
          },
        ]
      : [];

    return {
      id: issue.id,
      number: issue.number,
      question: issue.name || '',
      due_date: issue.due_date,
      parent_id: issue.parent_id,
      is_in_sprint: false, // Don't show sprint badge in release view
      isInSprint: false,
      responsibles: issue.responsibles || [],
      projectLinks: issue.projectLinks || [],
      updates,
    };
  });
};

export default function SprintDetailsPage() {
  const navigate = useNavigate();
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
      message.error(error.response?.data?.error || 'Не удалось загрузить данные спринта');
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
        <p>Спринт не найден</p>
        <Button onClick={() => navigate(-1)}>Назад</Button>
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
            ← Вернуться к списку спринтов
          </Button>
        </div>
        <p style={{ color: '#595959', fontSize: '14px', marginTop: '0', marginBottom: '8px' }}>
          <strong>Название:</strong> {sprint.name || 'Релиз спринта'}
        </p>
        {sprint.goal && (
          <p style={{ color: '#595959', fontSize: '14px', marginTop: '0', marginBottom: '8px' }}>
            <strong>Цель:</strong> {sprint.goal}
          </p>
        )}
        <p style={{ color: '#595959', fontSize: '13px', marginTop: '8px', marginBottom: 0 }}>
          Дата релиза: {new Date(sprint.release_date).toLocaleString('ru-RU')}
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
          userPermission="VIEWER"
          setHiddenColumns={() => {}}
          setIssues={() => {}}
          readOnly={true}
        />
      </div>
    </div>
  );
}
