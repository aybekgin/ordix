// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { In, Between, IsNull } from 'typeorm';
import { Issue } from '../entities/Issue';
import { IssueUpdate, StatusType } from '../entities/IssueUpdate';
import { IssueProject, IssueLinkType } from '../entities/IssueProject';
import { Project } from '../entities/Project';
import { SprintIssue } from '../entities/SprintIssue';
import { SprintRelease } from '../entities/SprintRelease';

const ACTIVE_STATUSES: StatusType[] = [
  StatusType.PROGRESS,
  StatusType.REVIEW,
  StatusType.TEST,
];

const CLOSED_STATUSES: StatusType[] = [StatusType.DONE, StatusType.CLOSED];

export const STATUS_LABELS_RU: Record<StatusType, string> = {
  [StatusType.CLOSED]: 'Закрыто',
  [StatusType.FROZEN]: 'Заморожено',
  [StatusType.DONE]: 'Исполнено',
  [StatusType.REVIEW]: 'На ревью',
  [StatusType.TEST]: 'На тесте',
  [StatusType.PROGRESS]: 'В работе',
  [StatusType.BACKLOG]: 'Бэклог',
};

const STALE_DAYS_DEFAULT = 3;
const OVERLOAD_THRESHOLD_DEFAULT = 5;
const MULTI_SPRINT_THRESHOLD_DEFAULT = 3;
const FROZEN_DAYS_DEFAULT = 3;

type IssueRef = { issueId: string; ref: string; name: string };

export interface StaleIssue extends IssueRef {
  executor: string | null;
  daysSinceUpdate: number;
  status: string | null;
}

export interface ReopenEvent extends IssueRef {
  fromStatus: string;
  toStatus: string;
  date: string;
  by: string;
}

export interface NewBug extends IssueRef {
  createdAt: string;
  executor: string | null;
}

export interface FrozenIssue extends IssueRef {
  daysFrozen: number;
  executor: string | null;
}

export interface MultiSprintIssue extends IssueRef {
  sprintCount: number;
  status: string | null;
}

export interface ClosedNoDone extends IssueRef {
  closedAt: string | null;
  by: string | null;
}

export interface EscalationEvent extends IssueRef {
  toProject: string;
  date: string;
}

export interface UserLoad {
  userId: string;
  name: string;
  activeCount: number;
}

export interface IdleUser {
  userId: string;
  name: string;
  reason: string;
}

export interface BreakdownItem {
  issueId: string;
  ref: string;
  name: string;
}

export interface AssigneeStatusBucket {
  status: string;
  statusLabel: string;
  items: BreakdownItem[];
}

export interface AssigneeGroup {
  userId: string | null;
  name: string;
  buckets: AssigneeStatusBucket[];
}

export interface SprintBreakdown {
  active: AssigneeGroup[];
  backlog: AssigneeGroup[];
  backlogTotal: number;
}

export interface SprintBurndown {
  sprintName: string | null;
  total: number;
  completed: number;
  active: number;
  backlog: number;
  bugs: number;
  completionPercent: number;
  statusCounts: Record<string, number>; // per-status counts using StatusType keys (PROGRESS/DONE/...)
}

export interface RedFlags {
  staleIssues: StaleIssue[];
  reopens: ReopenEvent[];
  newBugs: NewBug[];
  escalations: EscalationEvent[];
  overloadedUsers: UserLoad[];
  idleUsers: IdleUser[];
  frozenIssues: FrozenIssue[];
  multiSprintIssues: MultiSprintIssue[];
  closedNoDone: ClosedNoDone[];
  sprintBurndown: SprintBurndown | null;
}

export interface ProjectMeta {
  id: string;
  code: string;
  name: string;
}

export interface DashboardReport {
  project: ProjectMeta;
  period: { from: string; to: string };
  statusSnapshot: Record<string, number>;
  totalIssues: number;
  redFlags: RedFlags;
  thresholds: { staleDays: number; overload: number; multiSprint: number };
  sprintBreakdown: SprintBreakdown;
}

export interface DailyActivityItem {
  issueId: string;
  ref: string;
  issueName: string;
  status: string | null;
  comment: string;
  createdAt: string;
}

export interface DailyActivityGroup {
  userId: string;
  name: string;
  updates: DailyActivityItem[];
}

export interface FlagCounts {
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

export interface PreviousDay {
  date: string;
  statusSnapshot: Record<string, number>;
  totalIssues: number;
  inSprintCount: number;
  flagCounts: FlagCounts;
}

export interface DailyReport extends DashboardReport {
  date: string;
  activityByUser: DailyActivityGroup[];
  previous: PreviousDay | null;
}

export interface PreviousRelease {
  sprintName: string | null;
  releaseDate: string;
  total: number;
  completed: number;
  bugs: number;
  completionPercent: number;
  statusSnapshot: Record<string, number>;
}

export interface SprintReport {
  project: ProjectMeta;
  currentSprintName: string | null;
  periodFrom: string;
  current: DashboardReport;
  previous: PreviousRelease | null;
}

export class ReportService {
  private issueRepo = AppDataSource.getRepository(Issue);
  private updateRepo = AppDataSource.getRepository(IssueUpdate);
  private linkRepo = AppDataSource.getRepository(IssueProject);
  private projectRepo = AppDataSource.getRepository(Project);
  private sprintIssueRepo = AppDataSource.getRepository(SprintIssue);
  private sprintReleaseRepo = AppDataSource.getRepository(SprintRelease);

  async dashboard(
    projectId: string,
    from: Date,
    to: Date,
    options?: { sprintOnly?: boolean }
  ): Promise<DashboardReport> {
    const project = await this.projectRepo.findOne({ where: { id: projectId } });
    if (!project) throw new Error('Project not found');

    const links = await this.linkRepo.find({ where: { project_id: projectId } });
    const issueIds = links.map((l) => l.issue_id);

    if (issueIds.length === 0) {
      return {
        project: { id: project.id, code: project.code, name: project.name },
        period: { from: formatDate(from), to: formatDate(to) },
        statusSnapshot: {},
        totalIssues: 0,
        redFlags: emptyFlags(),
        thresholds: { staleDays: STALE_DAYS_DEFAULT, overload: OVERLOAD_THRESHOLD_DEFAULT, multiSprint: MULTI_SPRINT_THRESHOLD_DEFAULT },
        sprintBreakdown: { active: [], backlog: [], backlogTotal: 0 },
      };
    }

    const issueWhere: any = {
      id: In(issueIds),
      deleted_at: IsNull(),
      completed_in_sprint: false,
    };
    if (options?.sprintOnly) {
      issueWhere.is_in_sprint = true;
    }

    const issues = await this.issueRepo.find({
      where: issueWhere,
      relations: [
        'projectLinks',
        'projectLinks.project',
        'responsibles',
        'responsibles.user',
      ],
    });

    const visibleIssueIds = issues.map((i) => i.id);
    if (visibleIssueIds.length === 0) {
      return {
        project: { id: project.id, code: project.code, name: project.name },
        period: { from: formatDate(from), to: formatDate(to) },
        statusSnapshot: {},
        totalIssues: 0,
        redFlags: emptyFlags(),
        thresholds: { staleDays: STALE_DAYS_DEFAULT, overload: OVERLOAD_THRESHOLD_DEFAULT, multiSprint: MULTI_SPRINT_THRESHOLD_DEFAULT },
        sprintBreakdown: { active: [], backlog: [], backlogTotal: 0 },
      };
    }

    const updates = await this.updateRepo.find({
      where: { issue_id: In(visibleIssueIds) },
      relations: ['author'],
      order: { created_at: 'ASC' },
    });

    const updatesByIssue = new Map<string, IssueUpdate[]>();
    for (const u of updates) {
      const arr = updatesByIssue.get(u.issue_id) || [];
      arr.push(u);
      updatesByIssue.set(u.issue_id, arr);
    }

    const linkByIssue = new Map<string, IssueProject>();
    for (const l of links) {
      linkByIssue.set(l.issue_id, l);
    }

    // Sprint counts per issue (past releases)
    const sprintCountRaw = await this.sprintIssueRepo
      .createQueryBuilder('si')
      .select('si.issue_id', 'issue_id')
      .addSelect('COUNT(DISTINCT si.sprint_release_id)', 'cnt')
      .where('si.issue_id IN (:...ids)', { ids: visibleIssueIds })
      .groupBy('si.issue_id')
      .getRawMany();
    const sprintCountByIssue = new Map<string, number>();
    for (const row of sprintCountRaw) {
      sprintCountByIssue.set(row.issue_id, parseInt(row.cnt, 10) || 0);
    }

    const statusSnapshot = this.computeStatusSnapshot(issues, updatesByIssue, to);
    const redFlags = this.computeFlags({
      project,
      issues,
      updatesByIssue,
      linkByIssue,
      sprintCountByIssue,
      from,
      to,
    });
    const sprintBreakdown = this.computeSprintBreakdown(project, issues, updatesByIssue, to);

    return {
      project: { id: project.id, code: project.code, name: project.name },
      period: { from: formatDate(from), to: formatDate(to) },
      statusSnapshot,
      totalIssues: issues.length,
      redFlags,
      thresholds: { staleDays: STALE_DAYS_DEFAULT, overload: OVERLOAD_THRESHOLD_DEFAULT, multiSprint: MULTI_SPRINT_THRESHOLD_DEFAULT },
      sprintBreakdown,
    };
  }

  private computeSprintBreakdown(
    project: Project,
    issues: Issue[],
    updatesByIssue: Map<string, IssueUpdate[]>,
    asOf: Date
  ): SprintBreakdown {
    const sprintIssues = issues.filter((i) => i.is_in_sprint && !i.completed_in_sprint);
    const activeMap = new Map<string, AssigneeGroup>();
    const backlogMap = new Map<string, AssigneeGroup>();
    let backlogTotal = 0;

    for (const issue of sprintIssues) {
      const updates = updatesByIssue.get(issue.id) || [];
      const lastBeforeAs = [...updates]
        .filter((u) => u.created_at.getTime() <= asOf.getTime())
        .pop();
      const status = lastBeforeAs?.status_type ?? StatusType.BACKLOG;
      // Executor for UI breakdown: first IssueResponsible (project details shows this)
      const executor = issue.responsibles?.[0]?.user ?? null;
      const userId = executor?.id ?? '__unassigned__';
      const userName = executor?.name ?? 'Без исполнителя';

      const originLink = issue.projectLinks?.find(
        (l) => l.link_type === IssueLinkType.ORIGIN
      );
      const ref = originLink
        ? `${originLink.project?.code ?? project.code}-${originLink.number ?? '?'}`
        : `${project.code}-?`;
      const item: BreakdownItem = { issueId: issue.id, ref, name: issue.name };

      if (status === StatusType.BACKLOG) {
        if (!backlogMap.has(userId)) {
          backlogMap.set(userId, {
            userId: executor?.id ?? null,
            name: userName,
            buckets: [
              { status: 'BACKLOG', statusLabel: STATUS_LABELS_RU[StatusType.BACKLOG], items: [] },
            ],
          });
        }
        backlogMap.get(userId)!.buckets[0].items.push(item);
        backlogTotal++;
      } else {
        if (!activeMap.has(userId)) {
          activeMap.set(userId, {
            userId: executor?.id ?? null,
            name: userName,
            buckets: [],
          });
        }
        const group = activeMap.get(userId)!;
        let bucket = group.buckets.find((b) => b.status === status);
        if (!bucket) {
          bucket = {
            status,
            statusLabel: STATUS_LABELS_RU[status],
            items: [],
          };
          group.buckets.push(bucket);
        }
        bucket.items.push(item);
      }
    }

    const byName = (a: AssigneeGroup, b: AssigneeGroup) => a.name.localeCompare(b.name, 'ru');
    return {
      active: Array.from(activeMap.values()).sort(byName),
      backlog: Array.from(backlogMap.values()).sort(byName),
      backlogTotal,
    };
  }

  async daily(projectId: string, date: Date): Promise<DailyReport> {
    const dayStart = new Date(date);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setUTCHours(23, 59, 59, 999);

    const base = await this.dashboard(projectId, dayStart, dayEnd);

    const links = await this.linkRepo.find({ where: { project_id: projectId } });
    const linkByIssue = new Map<string, IssueProject>();
    for (const l of links) linkByIssue.set(l.issue_id, l);

    const visibleIssues = await this.issueRepo.find({
      where: {
        id: In(links.map((l) => l.issue_id)),
        deleted_at: IsNull(),
        completed_in_sprint: false,
      },
      select: ['id'],
    });
    const visibleIssueIds = visibleIssues.map((i) => i.id);

    // ORIGIN links for ref labels (matches project details numbering)
    const originLinks = visibleIssueIds.length
      ? await this.linkRepo.find({
          where: { issue_id: In(visibleIssueIds), link_type: IssueLinkType.ORIGIN },
          relations: ['project'],
        })
      : [];
    const refByIssue = new Map<string, string>();
    for (const ol of originLinks) {
      refByIssue.set(
        ol.issue_id,
        `${ol.project?.code ?? base.project.code}-${ol.number ?? '?'}`
      );
    }

    const activityByUser: DailyActivityGroup[] = [];

    if (visibleIssueIds.length > 0) {
      const dailyUpdates = await this.updateRepo.find({
        where: {
          issue_id: In(visibleIssueIds),
          created_at: Between(dayStart, dayEnd),
        },
        relations: ['author', 'issue'],
        order: { created_at: 'ASC' },
      });

      const grouped = new Map<string, DailyActivityGroup>();
      for (const u of dailyUpdates) {
        if (!u.author) continue;
        const key = u.author_id;
        if (!grouped.has(key)) {
          grouped.set(key, { userId: key, name: u.author.name, updates: [] });
        }
        const fallbackLink = linkByIssue.get(u.issue_id);
        const ref =
          refByIssue.get(u.issue_id) ??
          (fallbackLink ? `${base.project.code}-${fallbackLink.number ?? '?'}` : `${base.project.code}-?`);
        grouped.get(key)!.updates.push({
          issueId: u.issue_id,
          ref,
          issueName: u.issue?.name ?? '(unknown)',
          status: u.status_type ? STATUS_LABELS_RU[u.status_type] : null,
          comment: u.comment ?? '',
          createdAt: u.created_at.toISOString(),
        });
      }
      activityByUser.push(...Array.from(grouped.values()));
    }

    // Previous day comparison
    const prevDayStart = new Date(dayStart);
    prevDayStart.setUTCDate(prevDayStart.getUTCDate() - 1);
    const prevDayEnd = new Date(prevDayStart);
    prevDayEnd.setUTCHours(23, 59, 59, 999);
    const prevReport = await this.dashboard(projectId, prevDayStart, prevDayEnd);
    const previous: PreviousDay = {
      date: formatDate(prevDayStart),
      statusSnapshot: prevReport.statusSnapshot,
      totalIssues: prevReport.totalIssues,
      inSprintCount: prevReport.redFlags.sprintBurndown?.total ?? 0,
      flagCounts: countFlags(prevReport.redFlags),
    };

    return { ...base, date: formatDate(dayStart), activityByUser, previous };
  }

  async sprint(projectId: string): Promise<SprintReport> {
    const project = await this.projectRepo.findOne({ where: { id: projectId } });
    if (!project) throw new Error('Project not found');

    const prevRelease = await this.sprintReleaseRepo.findOne({
      where: { project_id: projectId },
      order: { release_date: 'DESC' },
    });

    const from = prevRelease?.release_date ?? (project as any).created_at ?? new Date(0);
    const to = new Date();

    const current = await this.dashboard(projectId, from, to, { sprintOnly: true });

    let previous: PreviousRelease | null = null;
    if (prevRelease) {
      const stats = (prevRelease.statistics ?? '0.0').split('.');
      const completed = parseInt(stats[0] ?? '0', 10) || 0;
      const total = parseInt(stats[1] ?? '0', 10) || 0;
      const bugCount = await this.sprintIssueRepo
        .createQueryBuilder('si')
        .innerJoin('si.issue', 'i')
        .where('si.sprint_release_id = :id', { id: prevRelease.id })
        .andWhere(`i.issue_type = 'BUG'`)
        .getCount();

      const statusRows = await this.sprintIssueRepo
        .createQueryBuilder('si')
        .select('si.status_at_pack', 'status')
        .addSelect('COUNT(*)', 'cnt')
        .where('si.sprint_release_id = :id', { id: prevRelease.id })
        .groupBy('si.status_at_pack')
        .getRawMany();
      const prevStatusSnapshot: Record<string, number> = {};
      for (const row of statusRows) {
        const label = STATUS_LABELS_RU[row.status as StatusType] ?? row.status;
        prevStatusSnapshot[label] = parseInt(row.cnt, 10) || 0;
      }

      previous = {
        sprintName: prevRelease.name,
        releaseDate: prevRelease.release_date.toISOString().slice(0, 10),
        total,
        completed,
        bugs: bugCount,
        completionPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
        statusSnapshot: prevStatusSnapshot,
      };
    }

    return {
      project: { id: project.id, code: project.code, name: project.name },
      currentSprintName: project.sprint_name,
      periodFrom: formatDate(from),
      current,
      previous,
    };
  }

  private computeStatusSnapshot(
    issues: Issue[],
    updatesByIssue: Map<string, IssueUpdate[]>,
    asOf: Date
  ): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const issue of issues) {
      const updates = updatesByIssue.get(issue.id) || [];
      const lastBefore = [...updates]
        .filter((u) => u.created_at.getTime() <= asOf.getTime())
        .pop();
      const status = lastBefore?.status_type ?? StatusType.BACKLOG;
      const label = STATUS_LABELS_RU[status];
      counts[label] = (counts[label] || 0) + 1;
    }
    return counts;
  }

  private computeFlags(args: {
    project: Project;
    issues: Issue[];
    updatesByIssue: Map<string, IssueUpdate[]>;
    linkByIssue: Map<string, IssueProject>;
    sprintCountByIssue: Map<string, number>;
    from: Date;
    to: Date;
  }): RedFlags {
    const { project, issues, updatesByIssue, linkByIssue, sprintCountByIssue, from, to } = args;

    const staleIssues: StaleIssue[] = [];
    const reopens: ReopenEvent[] = [];
    const newBugs: NewBug[] = [];
    const frozenIssues: FrozenIssue[] = [];
    const multiSprintIssues: MultiSprintIssue[] = [];
    const closedNoDone: ClosedNoDone[] = [];
    const escalations: EscalationEvent[] = [];

    const overloadByUser = new Map<string, UserLoad>();
    const periodActiveUserIds = new Set<string>();
    const everSeenUsers = new Map<string, string>();

    const dayMs = 86_400_000;
    const staleCutoff = new Date(to.getTime() - STALE_DAYS_DEFAULT * dayMs);

    for (const issue of issues) {
      const link = linkByIssue.get(issue.id);
      const originLink = issue.projectLinks?.find(
        (l) => l.link_type === IssueLinkType.ORIGIN
      );
      const ref = originLink
        ? `${originLink.project?.code ?? project.code}-${originLink.number ?? '?'}`
        : `${project.code}-${link?.number ?? '?'}`;
      const updates = updatesByIssue.get(issue.id) || [];
      const lastUpdate = updates[updates.length - 1];
      const lastBeforeTo = [...updates]
        .filter((u) => u.created_at.getTime() <= to.getTime())
        .pop();
      const currentStatus = lastBeforeTo?.status_type ?? StatusType.BACKLOG;
      const executor = lastBeforeTo?.author ?? issue.responsibles?.[0]?.user ?? null;

      if (executor) {
        everSeenUsers.set(executor.id, executor.name);
      }

      // Stale: active status, last update older than threshold (relative to `to`)
      if (ACTIVE_STATUSES.includes(currentStatus)) {
        const lastActivityAt = lastBeforeTo?.created_at ?? issue.created_at;
        if (lastActivityAt.getTime() < staleCutoff.getTime()) {
          const days = Math.floor((to.getTime() - lastActivityAt.getTime()) / dayMs);
          staleIssues.push({
            issueId: issue.id,
            ref,
            name: issue.name,
            executor: executor?.name ?? null,
            daysSinceUpdate: days,
            status: STATUS_LABELS_RU[currentStatus],
          });
        }
      }

      // Frozen: current status is FROZEN; compute days since transition into FROZEN
      if (currentStatus === StatusType.FROZEN) {
        let frozenSince: Date | null = null;
        let walkPrev: StatusType | null = null;
        for (const u of updates) {
          if (u.created_at.getTime() > to.getTime()) break;
          if (u.status_type === StatusType.FROZEN && walkPrev !== StatusType.FROZEN) {
            frozenSince = u.created_at;
          }
          if (u.status_type && u.status_type !== StatusType.FROZEN) {
            frozenSince = null;
          }
          if (u.status_type) walkPrev = u.status_type;
        }
        const sinceAt = frozenSince ?? issue.created_at;
        const days = Math.floor((to.getTime() - sinceAt.getTime()) / dayMs);
        if (days > FROZEN_DAYS_DEFAULT) {
          frozenIssues.push({
            issueId: issue.id,
            ref,
            name: issue.name,
            daysFrozen: days,
            executor: executor?.name ?? null,
          });
        }
      }

      // Multi-sprint: linked to >= N sprint releases (+1 if currently in sprint)
      // Exclude finished states — closing/done means it's not "hanging" anymore
      const pastSprints = sprintCountByIssue.get(issue.id) ?? 0;
      const totalSprints = pastSprints + (issue.is_in_sprint ? 1 : 0);
      if (
        totalSprints >= MULTI_SPRINT_THRESHOLD_DEFAULT &&
        !CLOSED_STATUSES.includes(currentStatus)
      ) {
        multiSprintIssues.push({
          issueId: issue.id,
          ref,
          name: issue.name,
          sprintCount: totalSprints,
          status: STATUS_LABELS_RU[currentStatus],
        });
      }

      // Closed without execution: currentStatus=CLOSED AND no DONE update ever
      if (currentStatus === StatusType.CLOSED) {
        const hadDone = updates.some(
          (u) =>
            u.status_type === StatusType.DONE &&
            u.created_at.getTime() <= to.getTime()
        );
        if (!hadDone) {
          closedNoDone.push({
            issueId: issue.id,
            ref,
            name: issue.name,
            closedAt: lastBeforeTo?.created_at?.toISOString().slice(0, 10) ?? null,
            by: lastBeforeTo?.author?.name ?? null,
          });
        }
      }

      // Overload: count of active issues per executor
      if (executor && ACTIVE_STATUSES.includes(currentStatus)) {
        const entry = overloadByUser.get(executor.id) || {
          userId: executor.id,
          name: executor.name,
          activeCount: 0,
        };
        entry.activeCount += 1;
        overloadByUser.set(executor.id, entry);
      }

      // Reopen + reassign within period
      const periodUpdates = updates.filter(
        (u) =>
          u.created_at.getTime() >= from.getTime() &&
          u.created_at.getTime() <= to.getTime()
      );

      let prevStatus: StatusType | null = null;
      // Initialize prevStatus from last update before `from`
      const beforePeriod = updates.filter(
        (u) => u.created_at.getTime() < from.getTime()
      );
      if (beforePeriod.length > 0) {
        prevStatus = beforePeriod[beforePeriod.length - 1].status_type;
      }

      for (const u of periodUpdates) {
        if (
          prevStatus &&
          CLOSED_STATUSES.includes(prevStatus) &&
          u.status_type &&
          !CLOSED_STATUSES.includes(u.status_type)
        ) {
          reopens.push({
            issueId: issue.id,
            ref,
            name: issue.name,
            fromStatus: STATUS_LABELS_RU[prevStatus],
            toStatus: STATUS_LABELS_RU[u.status_type],
            date: u.created_at.toISOString().slice(0, 10),
            by: u.author?.name ?? 'unknown',
          });
        }
        if (u.status_type) prevStatus = u.status_type;
        if (u.author_id) periodActiveUserIds.add(u.author_id);
      }

      // New bugs in period
      const createdAt = issue.created_at;
      if (
        issue.issue_type === 'BUG' &&
        createdAt.getTime() >= from.getTime() &&
        createdAt.getTime() <= to.getTime()
      ) {
        newBugs.push({
          issueId: issue.id,
          ref,
          name: issue.name,
          createdAt: createdAt.toISOString().slice(0, 10),
          executor: issue.responsibles?.[0]?.user?.name ?? null,
        });
      }

      // Escalations: this project is ORIGIN, issue has ESCALATED link created in period
      const escalationOriginLink = issue.projectLinks?.find(
        (l) => l.project_id === project.id && l.link_type === IssueLinkType.ORIGIN
      );
      if (escalationOriginLink) {
        for (const l of issue.projectLinks || []) {
          if (
            l.link_type === IssueLinkType.ESCALATED &&
            l.created_at.getTime() >= from.getTime() &&
            l.created_at.getTime() <= to.getTime()
          ) {
            escalations.push({
              issueId: issue.id,
              ref,
              name: issue.name,
              toProject: l.project?.code ?? l.project_id,
              date: l.created_at.toISOString().slice(0, 10),
            });
          }
        }
      }
    }

    // Idle: users seen as executors but no activity in period
    const idleUsers: IdleUser[] = [];
    for (const [userId, name] of everSeenUsers.entries()) {
      if (!periodActiveUserIds.has(userId)) {
        idleUsers.push({ userId, name, reason: 'Нет апдейтов за период' });
      }
    }

    const overloadedUsers = Array.from(overloadByUser.values())
      .filter((u) => u.activeCount > OVERLOAD_THRESHOLD_DEFAULT)
      .sort((a, b) => b.activeCount - a.activeCount);

    const sprintBurndown = this.computeSprintBurndown(args.project, args.issues, updatesByIssue, to);

    return {
      staleIssues: staleIssues.sort((a, b) => b.daysSinceUpdate - a.daysSinceUpdate),
      reopens,
      newBugs,
      escalations,
      overloadedUsers,
      idleUsers,
      frozenIssues: frozenIssues.sort((a, b) => b.daysFrozen - a.daysFrozen),
      multiSprintIssues: multiSprintIssues.sort((a, b) => b.sprintCount - a.sprintCount),
      closedNoDone,
      sprintBurndown,
    };
  }

  private computeSprintBurndown(
    project: Project,
    issues: Issue[],
    updatesByIssue: Map<string, IssueUpdate[]>,
    asOf: Date
  ): SprintBurndown | null {
    if (!project.sprint_name) return null;

    const sprintIssues = issues.filter((i) => i.is_in_sprint && !i.completed_in_sprint);
    let completed = 0;
    let active = 0;
    let backlog = 0;
    let bugs = 0;
    const statusCounts: Record<string, number> = {};

    for (const issue of sprintIssues) {
      const updates = updatesByIssue.get(issue.id) || [];
      const last = [...updates]
        .filter((u) => u.created_at.getTime() <= asOf.getTime())
        .pop();
      const status = last?.status_type ?? StatusType.BACKLOG;

      statusCounts[status] = (statusCounts[status] || 0) + 1;

      if (CLOSED_STATUSES.includes(status)) completed++;
      else if (ACTIVE_STATUSES.includes(status)) active++;
      else backlog++;

      if (issue.issue_type === 'BUG') bugs++;
    }

    const total = sprintIssues.length;
    const completionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      sprintName: project.sprint_name,
      total,
      completed,
      active,
      backlog,
      bugs,
      completionPercent,
      statusCounts,
    };
  }

}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function countFlags(flags: RedFlags): FlagCounts {
  return {
    stale: flags.staleIssues.length,
    reopens: flags.reopens.length,
    newBugs: flags.newBugs.length,
    escalations: flags.escalations.length,
    overloaded: flags.overloadedUsers.length,
    idle: flags.idleUsers.length,
    frozen: flags.frozenIssues.length,
    multiSprint: flags.multiSprintIssues.length,
    closedNoDone: flags.closedNoDone.length,
  };
}

function emptyFlags(): RedFlags {
  return {
    staleIssues: [],
    reopens: [],
    newBugs: [],
    escalations: [],
    overloadedUsers: [],
    idleUsers: [],
    frozenIssues: [],
    multiSprintIssues: [],
    closedNoDone: [],
    sprintBurndown: null,
  };
}
