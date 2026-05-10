import { useParams, useNavigate } from 'react-router-dom';
import { Spin, App as AntApp, Button } from 'antd';
import { useEffect } from 'react';
import { useProjectData } from '../hooks/useProjectData';
import { IssueTableContainer } from '../components';
import { useLayoutActions } from '../components/Layout';

/**
 * ProjectDetailsPage - Главная страница проекта с таблицей задач
 *
 * После рефакторинга этот компонент стал очень простым:
 * - Загружает данные через useProjectData hook
 * - Отображает IssueTableContainer для таблицы
 *
 * Все логика таблицы вынесена в IssueTableContainer (1028 строк)
 * Было: 1968 строк → Теперь: 57 строк (-97%)
 */
export default function ProjectDetailsPage() {
  const navigate = useNavigate();
  const { projectCode: projectCodeParam } = useParams<{ projectCode: string }>();
  const { message } = AntApp.useApp();
  const { setHeaderActions } = useLayoutActions();

  // Load project data using custom hook
  const {
    issues,
    projectName,
    projectCode,
    projectId: loadedProjectId,
    projectParentId,
    projectCompanyId,
    projectPath,
    projectColumns,
    hiddenColumns,
    userPermission,
    loading,
    setIssues,
    setHiddenColumns,
  } = useProjectData(projectCodeParam);

  // Set header actions when component mounts
  useEffect(() => {
    setHeaderActions(
      <Button
        type="primary"
        size="middle"
        style={{
          backgroundColor: '#52c41a',
          borderColor: '#52c41a',
        }}
        onClick={() => {
          // TODO: Implement sprint packaging logic
          message.info('Упаковка спринта - в разработке');
        }}
      >
        Упаковать спринт
      </Button>
    );

    // Cleanup on unmount
    return () => setHeaderActions(null);
  }, [setHeaderActions, message]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: '#fff' }}>
      {/* Main table container - all logic encapsulated here */}
      <IssueTableContainer
        issues={issues}
        projectCode={projectCode}
        projectId={loadedProjectId || ''}
        projectName={projectName}
        projectParentId={projectParentId}
        projectCompanyId={projectCompanyId}
        projectPath={projectPath}
        projectColumns={projectColumns}
        hiddenColumns={hiddenColumns}
        userPermission={userPermission}
        setHiddenColumns={setHiddenColumns}
        setIssues={setIssues}
      />
    </div>
  );
}
