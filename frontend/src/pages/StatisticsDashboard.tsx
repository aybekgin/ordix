// SPDX-License-Identifier: AGPL-3.0-only

import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Card,
  Row,
  Col,
  DatePicker,
  Button,
  Space,
  Spin,
  Empty,
  Tag,
  Progress,
  List,
  Typography,
  message,
  Segmented,
  Alert,
  Modal,
} from 'antd';
import {
  ArrowLeftOutlined,
  ClockCircleOutlined,
  RetweetOutlined,
  BugOutlined,
  ArrowUpOutlined,
  WarningOutlined,
  PauseCircleOutlined,
  SnippetsOutlined,
  HistoryOutlined,
  StopOutlined,
} from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { reportAPI, issueAPI } from '../services/api';
import { getStatusInfo } from '../utils/cellRenderers';
import IssueChartPanel from '../components/IssueChartPanel';
import { StatisticsPdfDocument } from '../utils/StatisticsPdfDocument';
import { pdf } from '@react-pdf/renderer';
import { FilePdfOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

interface IssueRef {
  issueId: string;
  ref: string;
  name: string;
}

interface FlagCounts {
  stale: number;
  reopens: number;
  newBugs: number;
  escalations: number;
  overloaded: number;
  idle: number;
  frozen: number;
  multiSprint: number;
  closedNoDone: number;
}

interface SprintBurndown {
  sprintName: string | null;
  total: number;
  completed: number;
  active: number;
  backlog: number;
  bugs: number;
  completionPercent: number;
  statusCounts: Record<string, number>;
}

const STATUS_ORDER = ['PROGRESS', 'REVIEW', 'TEST', 'DONE', 'CLOSED', 'FROZEN', 'BACKLOG'];
const STATUS_LABELS_RU: Record<string, string> = {
  PROGRESS: 'В работе',
  REVIEW: 'На ревью',
  TEST: 'На тесте',
  DONE: 'Исполнено',
  CLOSED: 'Закрыто',
  FROZEN: 'Заморожено',
  BACKLOG: 'Бэклог',
};

interface RedFlagsData {
  staleIssues: Array<IssueRef & { executor: string | null; daysSinceUpdate: number; status: string | null }>;
  reopens: Array<IssueRef & { fromStatus: string; toStatus: string; date: string; by: string }>;
  newBugs: Array<IssueRef & { createdAt: string; executor: string | null }>;
  escalations: Array<IssueRef & { toProject: string; date: string }>;
  overloadedUsers: Array<{ userId: string; name: string; activeCount: number }>;
  idleUsers: Array<{ userId: string; name: string; reason: string }>;
  frozenIssues: Array<IssueRef & { daysFrozen: number; executor: string | null }>;
  multiSprintIssues: Array<IssueRef & { sprintCount: number; status: string | null }>;
  closedNoDone: Array<IssueRef & { closedAt: string | null; by: string | null }>;
  sprintBurndown: SprintBurndown | null;
}

interface BreakdownItem {
  issueId: string;
  ref: string;
  name: string;
}

interface AssigneeStatusBucket {
  status: string;
  statusLabel: string;
  items: BreakdownItem[];
}

interface AssigneeGroup {
  userId: string | null;
  name: string;
  buckets: AssigneeStatusBucket[];
}

interface SprintBreakdown {
  active: AssigneeGroup[];
  backlog: AssigneeGroup[];
  backlogTotal: number;
}

interface DashboardReport {
  project: { id: string; code: string; name: string };
  period: { from: string; to: string };
  statusSnapshot: Record<string, number>;
  totalIssues: number;
  redFlags: RedFlagsData;
  thresholds: { staleDays: number; overload: number; multiSprint: number };
  sprintBreakdown: SprintBreakdown;
}

interface PreviousDay {
  date: string;
  statusSnapshot: Record<string, number>;
  totalIssues: number;
  inSprintCount: number;
  flagCounts: FlagCounts;
}

interface DailyReport extends DashboardReport {
  date: string;
  activityByUser: Array<{
    userId: string;
    name: string;
    updates: Array<{ issueId: string; ref: string; issueName: string; status: string | null; comment: string; createdAt: string }>;
  }>;
  previous: PreviousDay | null;
}

interface PreviousRelease {
  sprintName: string | null;
  releaseDate: string;
  total: number;
  completed: number;
  bugs: number;
  completionPercent: number;
  statusSnapshot: Record<string, number>;
}

interface SprintReport {
  project: { id: string; code: string; name: string };
  currentSprintName: string | null;
  periodFrom: string;
  current: DashboardReport;
  previous: PreviousRelease | null;
}

type Mode = 'daily' | 'sprint';

export default function StatisticsDashboard() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const [mode, setMode] = useState<Mode>('daily');
  const [date, setDate] = useState<Dayjs>(dayjs());

  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [sprintReport, setSprintReport] = useState<SprintReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [openIssueId, setOpenIssueId] = useState<string | null>(null);

  const fetchReport = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      if (mode === 'daily') {
        const res = await reportAPI.daily(projectId, date.format('YYYY-MM-DD'));
        setDailyReport(res.data);
        setSprintReport(null);
      } else {
        const res = await reportAPI.sprint(projectId);
        setSprintReport(res.data);
        setDailyReport(null);
      }
    } catch (e: any) {
      message.error(e?.response?.data?.error || t('stats.loadReportFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, mode]);

  const handleDownloadPdf = async () => {
    if (!activeReport) return;
    setDownloadingPdf(true);
    try {
      const burndown = activeReport.redFlags.sprintBurndown;
      const inSprintCount = burndown?.total ?? 0;
      const outSprintCount = activeReport.totalIssues - inSprintCount;

      const statusDeltas: Record<string, number> = {};
      const prevSnap =
        mode === 'daily'
          ? dailyReport?.previous?.statusSnapshot
          : sprintReport?.previous?.statusSnapshot;
      if (prevSnap && burndown) {
        for (const key of Object.keys(burndown.statusCounts)) {
          const label = ({
            PROGRESS: 'В работе',
            REVIEW: 'На ревью',
            TEST: 'На тесте',
            DONE: 'Исполнено',
            CLOSED: 'Закрыто',
            FROZEN: 'Заморожено',
            BACKLOG: 'Бэклог',
          } as Record<string, string>)[key];
          if (label && prevSnap[label] !== undefined) {
            statusDeltas[key] = burndown.statusCounts[key] - prevSnap[label];
          }
        }
      }

      const common = {
        projectCode: activeReport.project.code,
        projectName: activeReport.project.name,
        totalIssues: activeReport.totalIssues,
        inSprint: inSprintCount,
        outSprint: outSprintCount,
        sprintName: burndown?.sprintName ?? null,
        sprintCompleted: burndown?.completed ?? 0,
        sprintTotal: burndown?.total ?? 0,
        sprintPercent: burndown?.completionPercent ?? 0,
        statusCounts: burndown?.statusCounts ?? {},
        statusDeltas,
        breakdown: activeReport.sprintBreakdown,
        redFlags: activeReport.redFlags,
        thresholds: activeReport.thresholds,
      };

      const doc =
        mode === 'daily'
          ? (
              <StatisticsPdfDocument
                {...common}
                mode="daily"
                date={dailyReport?.date ?? date.format('YYYY-MM-DD')}
                prevDate={dailyReport?.previous?.date}
                inSprintDelta={
                  dailyReport?.previous
                    ? inSprintCount - dailyReport.previous.inSprintCount
                    : undefined
                }
                outSprintDelta={
                  dailyReport?.previous
                    ? outSprintCount -
                      (dailyReport.previous.totalIssues - dailyReport.previous.inSprintCount)
                    : undefined
                }
              />
            )
          : (
              <StatisticsPdfDocument
                {...common}
                mode="sprint"
                currentSprintName={sprintReport?.currentSprintName ?? null}
                periodFrom={sprintReport?.periodFrom ?? ''}
                prevSprintName={sprintReport?.previous?.sprintName}
                prevReleaseDate={sprintReport?.previous?.releaseDate}
                inSprintDelta={
                  sprintReport?.previous
                    ? activeReport.totalIssues - sprintReport.previous.total
                    : undefined
                }
              />
            );

      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const filename =
        mode === 'daily'
          ? `report-${activeReport.project.code}-${date.format('YYYY-MM-DD')}.pdf`
          : `report-${activeReport.project.code}-sprint.pdf`;
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e: any) {
      message.error(t('stats.pdfFailed'));
      console.error(e);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const activeReport: DashboardReport | null =
    mode === 'daily' ? dailyReport : sprintReport?.current ?? null;

  const totalFlags = useMemo(() => {
    if (!activeReport) return 0;
    const f = activeReport.redFlags;
    return (
      f.staleIssues.length +
      f.reopens.length +
      f.newBugs.length +
      f.escalations.length +
      f.overloadedUsers.length +
      f.idleUsers.length +
      f.frozenIssues.length +
      f.multiSprintIssues.length +
      f.closedNoDone.length
    );
  }, [activeReport]);

  const headerCode = activeReport?.project.code ?? '';

  return (
    <div style={{ padding: 24, width: '100%', background: '#fafbfc', minHeight: '100vh' }}>
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        {/* Toolbar */}
        <Space
          wrap
          size="middle"
          style={{ width: '100%', justifyContent: 'space-between' }}
        >
          <Space size="middle" align="center">
            <Button
              icon={<ArrowLeftOutlined />}
              shape="circle"
              onClick={() => navigate(-1)}
            />
            <Title level={3} style={{ margin: 0, fontWeight: 600 }}>
              {t('stats.title')}{headerCode ? ' · ' : ''}
              {headerCode && <span style={{ color: '#667eea' }}>{headerCode}</span>}
            </Title>
          </Space>
          <Button
            type="primary"
            icon={<FilePdfOutlined />}
            onClick={handleDownloadPdf}
            loading={downloadingPdf}
            disabled={!activeReport}
            style={{ borderRadius: 999 }}
          >
            {t('stats.downloadPdf')}
          </Button>
        </Space>

        {/* Mode selector + date */}
        <Card
          size="small"
          styles={{ body: { padding: '12px 16px' } }}
          style={{ borderRadius: 12 }}
        >
          <Space wrap size="middle" align="center">
            <Segmented
              size="large"
              className="stats-segmented"
              options={[
                { label: t('stats.daily'), value: 'daily' },
                { label: t('stats.sprint'), value: 'sprint' },
              ]}
              value={mode}
              onChange={(v) => setMode(v as Mode)}
              style={{ background: '#f0f2f5', borderRadius: 999, padding: 4 }}
            />
            <style>{`
              .stats-item-clickable:hover {
                background: #f5f5ff;
                border-radius: 6px;
              }
              .stats-segmented {
                --ant-segmented-item-hover-bg: transparent;
                --ant-segmented-item-hover-color: inherit;
                --ant-segmented-item-active-bg: transparent;
              }
              .stats-segmented .ant-segmented-item,
              .stats-segmented .ant-segmented-thumb {
                border-radius: 999px !important;
              }
              .stats-segmented .ant-segmented-item-label {
                padding: 0 18px;
              }
              .stats-segmented .ant-segmented-item:hover:not(.ant-segmented-item-selected),
              .stats-segmented .ant-segmented-item:focus:not(.ant-segmented-item-selected),
              .stats-segmented .ant-segmented-item:hover:not(.ant-segmented-item-selected)::after,
              .stats-segmented .ant-segmented-item:not(.ant-segmented-item-selected):hover .ant-segmented-item-label {
                background-color: transparent !important;
                background: transparent !important;
                box-shadow: none !important;
              }
              .stats-segmented .ant-segmented-item:hover:not(.ant-segmented-item-selected) .ant-segmented-item-label {
                color: inherit !important;
              }
            `}</style>
            {mode === 'daily' && (
              <DatePicker
                value={date}
                onChange={(d) => d && setDate(d)}
                format="DD.MM.YYYY"
                allowClear={false}
                disabledDate={(d) => d && d.isAfter(dayjs(), 'day')}
                style={{ borderRadius: 999, height: 36 }}
              />
            )}
            <Button
              type="primary"
              onClick={fetchReport}
              loading={loading}
              style={{ borderRadius: 999, height: 36 }}
            >
              {t('stats.refresh')}
            </Button>
          </Space>
        </Card>

        {loading && (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <Spin />
          </div>
        )}

        {!loading && !activeReport && <Empty description={t('common.noData')} />}

        {!loading && mode === 'sprint' && sprintReport && !sprintReport.previous && (
          <Alert
            type="info"
            showIcon
            message={t('stats.firstSprint', { date: sprintReport.periodFrom })}
            style={{ borderRadius: 12 }}
          />
        )}

        {!loading && activeReport && (
          <>
            {/* Summary strip */}
            <Card
              size="small"
              styles={{ body: { padding: '16px 20px' } }}
              style={{ borderRadius: 12 }}
            >
              <Space wrap size="large" split={<span style={{ color: '#e8e8e8' }}>│</span>}>
                {activeReport.redFlags.sprintBurndown && (
                  <Space size={10} align="center">
                    <span style={{ fontSize: 16, fontWeight: 600 }}>
                      🏃 {activeReport.redFlags.sprintBurndown.sprintName || '—'}
                    </span>
                    <div style={{ minWidth: 220 }}>
                      <Progress
                        percent={activeReport.redFlags.sprintBurndown.completionPercent}
                        strokeColor={{ from: '#667eea', to: '#764ba2' }}
                        format={(p) =>
                          `${activeReport.redFlags.sprintBurndown!.completed}/${activeReport.redFlags.sprintBurndown!.total} (${p}%)`
                        }
                      />
                    </div>
                  </Space>
                )}
                {mode === 'sprint' ? (
                  <SummaryStat
                    label={t('stats.issuesInSprint')}
                    value={activeReport.totalIssues}
                    prev={sprintReport?.previous?.total}
                  />
                ) : (
                  <>
                    <SummaryStat
                      label={t('stats.issuesInSprint')}
                      value={activeReport.redFlags.sprintBurndown?.total ?? 0}
                      prev={dailyReport?.previous?.inSprintCount}
                    />
                    <SummaryStat
                      label={t('stats.issuesOutSprint')}
                      value={
                        activeReport.totalIssues -
                        (activeReport.redFlags.sprintBurndown?.total ?? 0)
                      }
                      prev={
                        dailyReport?.previous
                          ? dailyReport.previous.totalIssues - dailyReport.previous.inSprintCount
                          : undefined
                      }
                    />
                  </>
                )}
              </Space>
            </Card>

            {activeReport.redFlags.sprintBurndown && (
              <Card
                size="small"
                styles={{ body: { padding: '14px 20px' } }}
                style={{ borderRadius: 12 }}
              >
                <Space wrap size="middle">
                  {STATUS_ORDER.filter(
                    (s) => (activeReport.redFlags.sprintBurndown!.statusCounts[s] ?? 0) > 0
                  ).map((statusKey) => {
                    const info = getStatusInfo(statusKey as any);
                    const label = STATUS_LABELS_RU[statusKey] ?? statusKey;
                    const value = activeReport.redFlags.sprintBurndown!.statusCounts[statusKey] ?? 0;
                    const prevSnap =
                      mode === 'sprint'
                        ? sprintReport?.previous?.statusSnapshot
                        : dailyReport?.previous?.statusSnapshot;
                    const prev = prevSnap?.[label];
                    return (
                      <StatusBadge
                        key={statusKey}
                        label={label}
                        value={value}
                        prev={prev}
                        bgColor={info.bgColor}
                        textColor={info.iconColor}
                        borderColor={info.borderColor}
                      />
                    );
                  })}
                </Space>
              </Card>
            )}

            <Row gutter={[16, 16]}>
              <Col xs={24} lg={12}>
                <Title level={4} style={{ margin: '0 0 12px', fontWeight: 600 }}>
                  {t('stats.distribution')}
                </Title>
                {activeReport.sprintBreakdown && (
                  activeReport.sprintBreakdown.active.length > 0 ||
                  activeReport.sprintBreakdown.backlog.length > 0
                ) ? (
                  <BreakdownSection
                    breakdown={activeReport.sprintBreakdown}
                    onItemClick={setOpenIssueId}
                  />
                ) : null}
              </Col>
              <Col xs={24} lg={12}>
                <Title level={4} style={{ margin: '0 0 12px', fontWeight: 600 }}>
                  {t('stats.needsAttention')}
                </Title>
                <Row gutter={[12, 12]}>
              {activeReport.redFlags.staleIssues.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<ClockCircleOutlined />}
                    title={t('stats.staleIssues', { days: activeReport.thresholds.staleDays })}
                    count={activeReport.redFlags.staleIssues.length}
                    color="#fa8c16"
                    items={activeReport.redFlags.staleIssues.map((s) => ({
                      title: `[${s.ref}] ${s.name}`,
                      description: `${s.executor || '—'} · ${s.daysSinceUpdate}${t('stats.daySuffix')} · ${s.status || '—'}`,
                      issueId: s.issueId,
                    }))}
                    onItemClick={setOpenIssueId}
                  />
                </Col>
              )}
              {activeReport.redFlags.reopens.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<RetweetOutlined />}
                    title={t('stats.reopens')}
                    count={activeReport.redFlags.reopens.length}
                    color="#722ed1"
                    items={activeReport.redFlags.reopens.map((r) => ({
                      title: `[${r.ref}] ${r.name}`,
                      description: `${r.fromStatus} → ${r.toStatus} · ${r.date} · ${r.by}`,
                      issueId: r.issueId,
                    }))}
                    onItemClick={setOpenIssueId}
                  />
                </Col>
              )}
              {activeReport.redFlags.newBugs.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<BugOutlined />}
                    title={t('stats.newBugs')}
                    count={activeReport.redFlags.newBugs.length}
                    color="#cf1322"
                    items={activeReport.redFlags.newBugs.map((b) => ({
                      title: `[${b.ref}] ${b.name}`,
                      description: `${b.executor || '—'} · ${b.createdAt}`,
                      issueId: b.issueId,
                    }))}
                    onItemClick={setOpenIssueId}
                  />
                </Col>
              )}
              {activeReport.redFlags.escalations.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<ArrowUpOutlined />}
                    title={t('stats.escalations')}
                    count={activeReport.redFlags.escalations.length}
                    color="#ff4d4f"
                    items={activeReport.redFlags.escalations.map((e) => ({
                      title: `[${e.ref}] ${e.name}`,
                      description: `→ ${e.toProject} · ${e.date}`,
                      issueId: e.issueId,
                    }))}
                    onItemClick={setOpenIssueId}
                  />
                </Col>
              )}
              {activeReport.redFlags.overloadedUsers.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<WarningOutlined />}
                    title={t('stats.overload', { count: activeReport.thresholds.overload })}
                    count={activeReport.redFlags.overloadedUsers.length}
                    color="#fa541c"
                    items={activeReport.redFlags.overloadedUsers.map((u) => ({
                      title: u.name,
                      description: t('stats.activeTasks', { count: u.activeCount }),
                    }))}
                  />
                </Col>
              )}
              {activeReport.redFlags.idleUsers.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<PauseCircleOutlined />}
                    title={t('stats.idle')}
                    count={activeReport.redFlags.idleUsers.length}
                    color="#8c8c8c"
                    items={activeReport.redFlags.idleUsers.map((u) => ({
                      title: u.name,
                      description: u.reason,
                    }))}
                  />
                </Col>
              )}
              {activeReport.redFlags.frozenIssues.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<SnippetsOutlined />}
                    title={t('stats.frozen3d')}
                    count={activeReport.redFlags.frozenIssues.length}
                    color="#13c2c2"
                    items={activeReport.redFlags.frozenIssues.map((f) => ({
                      title: `[${f.ref}] ${f.name}`,
                      description: `${f.executor || '—'} · ${t('stats.daysFrozen', { count: f.daysFrozen })}`,
                      issueId: f.issueId,
                    }))}
                    onItemClick={setOpenIssueId}
                  />
                </Col>
              )}
              {activeReport.redFlags.multiSprintIssues.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<HistoryOutlined />}
                    title={t('stats.multiSprint', { count: activeReport.thresholds.multiSprint })}
                    count={activeReport.redFlags.multiSprintIssues.length}
                    color="#eb2f96"
                    items={activeReport.redFlags.multiSprintIssues.map((m) => ({
                      title: `[${m.ref}] ${m.name}`,
                      description: `${t('stats.sprintsCount', { count: m.sprintCount })} · ${m.status || '—'}`,
                      issueId: m.issueId,
                    }))}
                    onItemClick={setOpenIssueId}
                  />
                </Col>
              )}
              {activeReport.redFlags.closedNoDone.length > 0 && (
                <Col span={24}>
                  <FlagCard
                    icon={<StopOutlined />}
                    title={t('stats.closedNoDone')}
                    count={activeReport.redFlags.closedNoDone.length}
                    color="#595959"
                    items={activeReport.redFlags.closedNoDone.map((c) => ({
                      title: `[${c.ref}] ${c.name}`,
                      description: `${c.by || '—'}${c.closedAt ? ' · ' + c.closedAt : ''}`,
                      issueId: c.issueId,
                    }))}
                    onItemClick={setOpenIssueId}
                  />
                </Col>
              )}
              {totalFlags === 0 && (
                <Col span={24}>
                  <Alert type="success" message={t('stats.noRedFlags')} showIcon />
                </Col>
              )}
                </Row>
              </Col>
            </Row>
          </>
        )}
      </Space>

      <IssueDetailsModal
        issueId={openIssueId}
        projectId={projectId}
        onClose={() => setOpenIssueId(null)}
      />
    </div>
  );
}

function IssueDetailsModal(props: {
  issueId: string | null;
  projectId: string | undefined;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!props.issueId) return;
    setLoading(true);
    issueAPI
      .getById(props.issueId, props.projectId)
      .then((res) => {
        const issueData = res.data;
        const today = new Date();
        const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(
          today.getMonth() + 1
        ).padStart(2, '0')}.${today.getFullYear()}`;
        const transformed = {
          id: issueData.id,
          number: issueData.number,
          question: issueData.name,
          due_date: issueData.due_date,
          parent_id: issueData.parent_id,
          projectLinks: issueData.projectLinks ?? [],
          updates: (issueData.updates ?? []).map((u: any) => {
            let displayDate = todayStr;
            if (u.created_at) {
              const d = new Date(u.created_at);
              displayDate = `${String(d.getDate()).padStart(2, '0')}.${String(
                d.getMonth() + 1
              ).padStart(2, '0')}.${d.getFullYear()}`;
            }
            return {
              id: u.id,
              date: displayDate === todayStr ? 'today' : displayDate,
              comment: u.comment,
              statusType: u.status_type,
              createdAt: u.created_at,
              responsibles: u.responsibles ?? [],
              author: u.author,
              due_date: u.due_date,
              project_id: u.project_id,
              projectInfo: u.projectInfo,
            };
          }),
        };
        setData(transformed);
      })
      .catch(() => message.error(t('stats.detailsLoadFailed')))
      .finally(() => setLoading(false));
  }, [props.issueId, props.projectId]);

  const today = new Date();
  const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(
    today.getMonth() + 1
  ).padStart(2, '0')}.${today.getFullYear()}`;

  return (
    <Modal
      open={!!props.issueId}
      onCancel={() => {
        props.onClose();
        setData(null);
      }}
      footer={[
        <Button
          key="close"
          onClick={() => {
            props.onClose();
            setData(null);
          }}
        >
          {t('common.close')}
        </Button>,
      ]}
      width={700}
      title={data ? `${t('stats.question')}: ${data.question}` : t('common.loading')}
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <Spin />
        </div>
      ) : !data ? (
        <Empty description={t('stats.notFound')} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <div style={{ marginBottom: '8px' }}>
              <strong>ID:</strong> {data.id}
            </div>
            <div style={{ marginBottom: '8px' }}>
              <strong>{t('stats.number')}:</strong> #{data.number}
            </div>
            {data.due_date && (
              <div style={{ marginBottom: '8px' }}>
                <strong>{t('stats.dueDate')}:</strong> {data.due_date}
              </div>
            )}
            {data.parent_id && (
              <div style={{ marginBottom: '8px' }}>
                <strong>{t('stats.parentIssue')}:</strong> {data.parent_id}
              </div>
            )}

            {data.projectLinks && data.projectLinks.length > 1 && (() => {
              const hasNonOrigin = data.projectLinks.some(
                (l: any) => l.link_type !== 'ORIGIN'
              );
              if (!hasNonOrigin) return null;
              const origin = data.projectLinks.find((l: any) => l.link_type === 'ORIGIN');
              const escalated = data.projectLinks.filter((l: any) => l.link_type === 'ESCALATED');
              const delegated = data.projectLinks.filter((l: any) => l.link_type === 'DELEGATED');
              const shared = data.projectLinks.filter((l: any) => l.link_type === 'SHARED');
              const fmt = (l: any) => {
                const code = l.project_code || l.project_id;
                return l.number ? `${code}-${l.number}` : code;
              };
              return (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '12px',
                    backgroundColor: '#f5f5f5',
                    borderRadius: '4px',
                  }}
                >
                  <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>
                    {t('stats.projectLinks')}:
                  </div>
                  {escalated.length > 0 && (
                    <div style={{ marginBottom: '8px' }}>
                      <span style={{ color: '#ff4d4f', marginRight: '8px' }}>↑</span>
                      <strong>{t('stats.escalatedTo')}:</strong>
                      <ul style={{ margin: '4px 0 0 24px', paddingLeft: 0, listStyle: 'none' }}>
                        {escalated.map((l: any) => (
                          <li key={l.id}>
                            • {l.project_name || l.project_code || l.project_id}
                            {l.number && (
                              <span style={{ marginLeft: 8, color: '#888', fontFamily: 'monospace' }}>
                                ({fmt(l)})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {delegated.length > 0 && (
                    <div style={{ marginBottom: '8px' }}>
                      <span style={{ color: '#1890ff', marginRight: '8px' }}>↓</span>
                      <strong>{t('stats.delegatedTo')}:</strong>
                      <ul style={{ margin: '4px 0 0 24px', paddingLeft: 0, listStyle: 'none' }}>
                        {delegated.map((l: any) => (
                          <li key={l.id}>
                            • {l.project_name || l.project_code || l.project_id}
                            {l.number && (
                              <span style={{ marginLeft: 8, color: '#888', fontFamily: 'monospace' }}>
                                ({fmt(l)})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {shared.length > 0 && (
                    <div style={{ marginBottom: '8px' }}>
                      <span style={{ color: '#52c41a', marginRight: '8px' }}>↔</span>
                      <strong>{t('stats.sharedTo')}:</strong>
                      <ul style={{ margin: '4px 0 0 24px', paddingLeft: 0, listStyle: 'none' }}>
                        {shared.map((l: any) => (
                          <li key={l.id}>
                            • {l.project_name || l.project_code || l.project_id}
                            {l.number && (
                              <span style={{ marginLeft: 8, color: '#888', fontFamily: 'monospace' }}>
                                ({fmt(l)})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {origin && (
                    <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                      Origin: {origin.project_name || origin.project_code || origin.project_id}
                      {origin.number && ` (${fmt(origin)})`}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '16px' }}>
            <h4 style={{ marginBottom: '12px', fontWeight: 600 }}>{t('stats.dynamics')}</h4>
            <IssueChartPanel updates={data.updates ?? []} />
          </div>

          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '16px' }}>
            <h4 style={{ marginBottom: '12px', fontWeight: 600 }}>{t('stats.commentHistory')}</h4>
            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {!data.updates || data.updates.length === 0 ? (
                <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>
                  {t('stats.noComments')}
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {[...data.updates]
                    .sort((a: any, b: any) => {
                      const dA = a.createdAt
                        ? new Date(a.createdAt)
                        : a.date === 'today'
                        ? new Date()
                        : new Date(a.date);
                      const dB = b.createdAt
                        ? new Date(b.createdAt)
                        : b.date === 'today'
                        ? new Date()
                        : new Date(b.date);
                      return dB.getTime() - dA.getTime();
                    })
                    .map((u: any, idx: number) => {
                      const info = getStatusInfo(u.statusType);
                      const originLink = data.projectLinks?.find(
                        (l: any) => l.link_type === 'ORIGIN'
                      );
                      const showProjectTag =
                        u.project_id &&
                        u.projectInfo &&
                        u.project_id !== originLink?.project_id;
                      return (
                        <div
                          key={idx}
                          style={{
                            padding: '12px',
                            backgroundColor: '#f5f5f5',
                            borderRadius: '4px',
                            borderLeft: `4px solid ${info.borderColor}`,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: '8px',
                            }}
                          >
                            <span style={{ fontWeight: 'bold', fontSize: '14px' }}>
                              {u.date === 'today' ? todayStr : u.date}
                            </span>
                            <span
                              style={{
                                fontSize: '12px',
                                padding: '2px 8px',
                                backgroundColor: '#fff',
                                borderRadius: '3px',
                              }}
                            >
                              {info.label}
                            </span>
                          </div>
                          <p
                            style={{
                              margin: 0,
                              whiteSpace: 'pre-wrap',
                              marginBottom: '8px',
                            }}
                          >
                            {u.comment}
                            {u.author && (
                              <span
                                style={{
                                  fontWeight: 'bold',
                                  color: '#1890ff',
                                  marginLeft: '8px',
                                }}
                              >
                                (с) {u.author.name}
                              </span>
                            )}
                            {showProjectTag && (
                              <span
                                style={{
                                  fontSize: '11px',
                                  color: '#666',
                                  marginLeft: '8px',
                                  backgroundColor: '#e6f7ff',
                                  padding: '2px 6px',
                                  borderRadius: '3px',
                                }}
                              >
                                из {u.projectInfo.code}
                              </span>
                            )}
                          </p>
                          {u.due_date && (
                            <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>
                              {t('stats.dueDate')}: {new Date(u.due_date).toLocaleDateString(i18n.language === 'kk' ? 'kk-KZ' : 'ru-RU')}
                            </div>
                          )}
                          {u.responsibles && u.responsibles.length > 0 && (
                            <div style={{ fontSize: '12px', color: '#666' }}>
                              {t('stats.assignees')}: {u.responsibles.map((r: any) => r.name).join(', ')}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function SummaryStat(props: { label: string; value: number; prev?: number; color?: string }) {
  return (
    <Space size={6} align="center">
      <Text type="secondary" style={{ fontSize: 13 }}>{props.label}:</Text>
      <span style={{ color: props.color, fontSize: 18, fontWeight: 600 }}>
        {props.value}
      </span>
      {props.prev !== undefined && <DeltaText cur={props.value} prev={props.prev} />}
    </Space>
  );
}

function BreakdownSection(props: {
  breakdown: SprintBreakdown;
  onItemClick: (issueId: string) => void;
}) {
  const { t } = useTranslation();
  const { active, backlog, backlogTotal } = props.breakdown;
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {active.length > 0 && (
        <Card
          size="small"
          styles={{ body: { padding: '16px 20px' } }}
          style={{ borderRadius: 12 }}
        >
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {active.map((g) => (
              <AssigneeBlock key={g.userId ?? g.name} group={g} onItemClick={props.onItemClick} />
            ))}
          </Space>
        </Card>
      )}
      {backlog.length > 0 && (
        <Card
          size="small"
          styles={{ body: { padding: '16px 20px' } }}
          style={{ borderRadius: 12 }}
          title={
            <Space>
              <span style={{ fontSize: 15, fontWeight: 600 }}>📋 {t('stats.sprintBacklog')}</span>
              <Tag
                style={{
                  margin: 0,
                  borderRadius: 999,
                  padding: '2px 12px',
                  fontWeight: 600,
                }}
              >
                {backlogTotal}
              </Tag>
            </Space>
          }
        >
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            {backlog.map((g) => (
              <div key={g.userId ?? g.name}>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>
                  {g.name}:
                </div>
                <div style={{ paddingLeft: 16 }}>
                  {g.buckets[0]?.items.map((item) => (
                    <div
                      key={item.issueId}
                      style={{
                        fontSize: 13,
                        padding: '3px 0',
                        cursor: 'pointer',
                        color: '#262626',
                      }}
                      className="stats-item-clickable"
                      onClick={() => props.onItemClick(item.issueId)}
                    >
                      • <span style={{ color: '#667eea', fontWeight: 500 }}>{item.ref}</span>{' '}
                      {item.name}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </Space>
        </Card>
      )}
    </Space>
  );
}

function AssigneeBlock(props: {
  group: AssigneeGroup;
  onItemClick: (issueId: string) => void;
}) {
  return (
    <div>
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>
        👤 {props.group.name}
      </div>
      <div style={{ paddingLeft: 20 }}>
        {props.group.buckets.map((b) => {
          const info = getStatusInfo(b.status as any);
          return (
            <div key={b.status} style={{ marginBottom: 6 }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '2px 10px',
                  borderRadius: 999,
                  background: info.bgColor,
                  color: info.iconColor,
                  border: `1px solid ${info.borderColor}`,
                  fontSize: 12,
                  fontWeight: 500,
                  marginBottom: 4,
                }}
              >
                {b.statusLabel}
              </span>
              <div style={{ paddingLeft: 12 }}>
                {b.items.map((item) => (
                  <div
                    key={item.issueId}
                    style={{
                      fontSize: 13,
                      padding: '3px 0',
                      cursor: 'pointer',
                      color: '#262626',
                    }}
                    className="stats-item-clickable"
                    onClick={() => props.onItemClick(item.issueId)}
                  >
                    • <span style={{ color: '#667eea', fontWeight: 500 }}>{item.ref}</span>{' '}
                    {item.name}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatusBadge(props: {
  label: string;
  value: number;
  prev?: number;
  bgColor: string;
  textColor: string;
  borderColor: string;
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 14px',
        borderRadius: 999,
        background: props.bgColor,
        color: props.textColor,
        border: `1px solid ${props.borderColor}`,
        fontSize: 13,
        fontWeight: 500,
      }}
    >
      {props.label}: <strong style={{ fontSize: 14 }}>{props.value}</strong>
      {props.prev !== undefined && (
        <DeltaText cur={props.value} prev={props.prev} />
      )}
    </span>
  );
}

function TagWithDelta(props: {
  color: string;
  label: string;
  value: number;
  prev?: number;
  invertColor?: boolean;
}) {
  return (
    <Tag
      color={props.color}
      style={{
        margin: 0,
        borderRadius: 999,
        padding: '4px 14px',
        fontSize: 13,
        fontWeight: 500,
      }}
    >
      {props.label}: <strong style={{ fontSize: 14 }}>{props.value}</strong>
      {props.prev !== undefined && (
        <DeltaText cur={props.value} prev={props.prev} invertColor={props.invertColor} />
      )}
    </Tag>
  );
}

function DeltaText({
  cur,
  prev,
  suffix = '',
}: {
  cur: number;
  prev: number;
  suffix?: string;
  invertColor?: boolean;
}) {
  const delta = cur - prev;
  if (delta === 0) return null;
  const sign = delta > 0 ? '+' : '−';
  return (
    <span style={{ color: '#8c8c8c', fontSize: 12, marginLeft: 6, fontWeight: 500 }}>
      ({sign}{Math.abs(delta)}{suffix})
    </span>
  );
}

function FlagCard(props: {
  icon: React.ReactNode;
  title: string;
  count: number;
  color: string;
  items: Array<{ title: string; description: string; issueId?: string }>;
  onItemClick?: (issueId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Card
      title={
        <Space size={10} align="center">
          <span
            style={{
              color: props.color,
              fontSize: 18,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: `${props.color}15`,
            }}
          >
            {props.icon}
          </span>
          <span style={{ fontSize: 15, fontWeight: 600 }}>{props.title}</span>
        </Space>
      }
      extra={
        <Tag
          color={props.count > 0 ? 'red' : 'default'}
          style={{
            margin: 0,
            borderRadius: 999,
            padding: '2px 12px',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {props.count}
        </Tag>
      }
      size="small"
      styles={{
        header: { padding: '10px 16px', minHeight: 52, borderBottom: '1px solid #f0f0f0' },
        body: { padding: '8px 16px' },
      }}
      style={{ height: '100%', borderRadius: 12 }}
    >
      {props.items.length === 0 ? (
        <Text type="secondary">—</Text>
      ) : (
        <List
          size="small"
          split={false}
          dataSource={props.items.slice(0, 8)}
          renderItem={(item) => {
            const clickable = !!(item.issueId && props.onItemClick);
            return (
              <List.Item
                style={{
                  padding: '8px 0',
                  cursor: clickable ? 'pointer' : 'default',
                }}
                onClick={() => clickable && props.onItemClick!(item.issueId!)}
                className={clickable ? 'stats-item-clickable' : undefined}
              >
                <div style={{ width: '100%' }}>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: clickable ? '#667eea' : '#262626',
                    }}
                  >
                    {item.title}
                  </div>
                  <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 2 }}>
                    {item.description}
                  </div>
                </div>
              </List.Item>
            );
          }}
          footer={
            props.items.length > 8 ? (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {t('stats.andMore', { count: props.items.length - 8 })}
              </Text>
            ) : null
          }
        />
      )}
    </Card>
  );
}

function statusColor(label: string): string {
  switch (label) {
    case 'В работе':
      return 'blue';
    case 'На ревью':
      return 'purple';
    case 'На тесте':
      return 'cyan';
    case 'Исполнено':
      return 'green';
    case 'Закрыто':
      return 'default';
    case 'Заморожено':
      return 'volcano';
    case 'Бэклог':
      return 'orange';
    default:
      return 'default';
  }
}
