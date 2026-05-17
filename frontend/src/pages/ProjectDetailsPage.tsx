// SPDX-License-Identifier: AGPL-3.0-only

import { useParams, useNavigate } from 'react-router-dom';
import { Spin, App as AntApp, Button } from 'antd';
import { useEffect, useState, useCallback } from 'react';
import { EditOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useProjectData } from '../hooks/useProjectData';
import { IssueTableContainer } from '../components';
import { SprintEditorModal } from '../components/SprintEditorModal';
import { SprintViewModal } from '../components/SprintViewModal';
import { ReleaseSprintModal } from '../components/ReleaseSprintModal';
import { useLayoutActions } from '../components/Layout';
import { issueAPI } from '../services/api';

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
  const { t } = useTranslation();
  const { setHeaderActions } = useLayoutActions();
  const [sprintViewVisible, setSprintViewVisible] = useState(false);
  const [sprintEditorVisible, setSprintEditorVisible] = useState(false);
  const [releaseSprintVisible, setReleaseSprintVisible] = useState(false);
  const [sprintLabelHovered, setSprintLabelHovered] = useState(false);

  // Load project data using custom hook
  const {
    issues,
    projectName,
    projectCode,
    projectId: loadedProjectId,
    projectParentId,
    projectCompanyId,
    projectSprintName,
    projectSprintGoal,
    projectPath,
    projectColumns,
    hiddenColumns,
    userPermission,
    loading,
    setIssues,
    setHiddenColumns,
    refreshProject,
  } = useProjectData(projectCodeParam);

  const handleReleaseSprint = useCallback(() => {
    if (!loadedProjectId) return;
    setReleaseSprintVisible(true);
  }, [loadedProjectId]);

  const handleReleaseSprintSuccess = useCallback(async () => {
    if (!loadedProjectId) return;

    try {
      // Reload entire page data to get fresh transformed issues
      window.location.reload();
    } catch (error: any) {
      message.error(t('projectDetails.refreshError'));
    }
  }, [loadedProjectId, message]);

  useEffect(() => {
    const canEdit = userPermission === 'OWNER' || userPermission === 'EDITOR';

    setHeaderActions(
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Sprint label with edit icon */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
          }}
          onMouseEnter={() => canEdit && setSprintLabelHovered(true)}
          onMouseLeave={() => setSprintLabelHovered(false)}
        >
          <span
            style={{ fontSize: '14px', color: '#595959' }}
            onClick={() => setSprintViewVisible(true)}
          >
            {t('projectDetails.sprint')}: <strong>{projectSprintName || t('projectDetails.noSprint')}</strong>
          </span>
          {canEdit && sprintLabelHovered && (
            <EditOutlined
              style={{ fontSize: '14px', color: '#1890ff' }}
              onClick={(e) => {
                e.stopPropagation();
                setSprintEditorVisible(true);
              }}
            />
          )}
        </div>

        {/* Sprint releases button */}
        <Button
          size="middle"
          onClick={() => navigate(`/projects/${loadedProjectId}/sprints`)}
        >
          {t('projectDetails.releases')}
        </Button>

        {/* Statistics dashboard button */}
        <Button
          size="middle"
          onClick={() => navigate(`/projects/${loadedProjectId}/statistics`)}
        >
          {t('projectDetails.statistics')}
        </Button>

        {/* Release sprint button */}
        <Button
          type="primary"
          size="middle"
          style={{
            backgroundColor: '#52c41a',
            borderColor: '#52c41a',
          }}
          onClick={handleReleaseSprint}
        >
          {t('projectDetails.releaseSprint')}
        </Button>
      </div>
    );

    // Cleanup on unmount
    return () => setHeaderActions(null);
  }, [setHeaderActions, projectSprintName, userPermission, sprintLabelHovered, handleReleaseSprint, loadedProjectId, navigate]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <>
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
          onDateFilterSearch={refreshProject}
        />
      </div>

      {/* Sprint view modal (read-only) */}
      <SprintViewModal
        visible={sprintViewVisible}
        sprintName={projectSprintName}
        sprintGoal={projectSprintGoal}
        onClose={() => setSprintViewVisible(false)}
      />

      {/* Sprint editor modal */}
      <SprintEditorModal
        visible={sprintEditorVisible}
        projectId={loadedProjectId || ''}
        initialName={projectSprintName}
        initialGoal={projectSprintGoal}
        onClose={() => setSprintEditorVisible(false)}
        onSuccess={refreshProject}
      />

      {/* Release sprint modal */}
      {releaseSprintVisible && (
        <ReleaseSprintModal
          visible={releaseSprintVisible}
          projectId={loadedProjectId || ''}
          initialName={projectSprintName}
          initialGoal={projectSprintGoal}
          issuesCount={issues.filter(issue => issue.isInSprint).length}
          onClose={() => setReleaseSprintVisible(false)}
          onSuccess={handleReleaseSprintSuccess}
        />
      )}
    </>
  );
}
