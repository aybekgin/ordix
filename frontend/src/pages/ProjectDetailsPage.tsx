import { useParams, useNavigate } from 'react-router-dom';
import { Spin, App as AntApp } from 'antd';
import { useProjectData } from '../hooks/useProjectData';
import { IssueTableContainer } from '../components';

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

  // Load project data using custom hook
  const {
    issues,
    projectName,
    projectCode,
    projectId,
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

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: '#fff', width: '100%', overflow: 'hidden' }}>
      {/* Main table container - all logic encapsulated here */}
      <IssueTableContainer
        issues={issues}
        projectCode={projectCode}
        projectId={projectId || ''}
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
