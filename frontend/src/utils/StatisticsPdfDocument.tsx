// SPDX-License-Identifier: AGPL-3.0-only

import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';

Font.register({
  family: 'Roboto',
  fonts: [
    {
      src: 'https://cdn.jsdelivr.net/gh/googlefonts/roboto@main/src/hinted/Roboto-Regular.ttf',
      fontWeight: 400,
    },
    {
      src: 'https://cdn.jsdelivr.net/gh/googlefonts/roboto@main/src/hinted/Roboto-Medium.ttf',
      fontWeight: 500,
    },
    {
      src: 'https://cdn.jsdelivr.net/gh/googlefonts/roboto@main/src/hinted/Roboto-Bold.ttf',
      fontWeight: 700,
    },
  ],
});

const STATUS_LABELS_RU: Record<string, string> = {
  PROGRESS: 'В работе',
  REVIEW: 'На ревью',
  TEST: 'На тесте',
  DONE: 'Исполнено',
  CLOSED: 'Закрыто',
  FROZEN: 'Заморожено',
  BACKLOG: 'Бэклог',
};

const STATUS_ORDER = ['PROGRESS', 'REVIEW', 'TEST', 'DONE', 'CLOSED', 'FROZEN', 'BACKLOG'];

const STATUS_COLORS: Record<string, { bg: string; fg: string; border: string }> = {
  PROGRESS: { bg: '#e6f7ff', fg: '#1890ff', border: '#1890ff' },
  REVIEW: { bg: '#fff0f6', fg: '#eb2f96', border: '#eb2f96' },
  TEST: { bg: '#f9f0ff', fg: '#722ed1', border: '#722ed1' },
  DONE: { bg: '#f6ffed', fg: '#52c41a', border: '#52c41a' },
  CLOSED: { bg: '#e8f5e9', fg: '#389e0d', border: '#389e0d' },
  FROZEN: { bg: '#fffbe6', fg: '#faad14', border: '#faad14' },
  BACKLOG: { bg: '#f5f5f5', fg: '#808080', border: '#808080' },
};

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Roboto',
    fontSize: 10,
    padding: 32,
    color: '#262626',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 18,
    fontWeight: 700,
    color: '#262626',
    marginBottom: 4,
  },
  titleAccent: {
    color: '#667eea',
  },
  subtitle: {
    fontSize: 11,
    color: '#595959',
    marginBottom: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#e8e8e8',
    marginVertical: 12,
  },
  section: {
    marginBottom: 12,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: 700,
    marginBottom: 8,
  },
  sprintLine: {
    flexDirection: 'row',
    alignItems: 'center',
    fontSize: 12,
    fontWeight: 500,
    marginBottom: 6,
  },
  progressTrack: {
    width: 160,
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginHorizontal: 8,
  },
  progressFill: {
    height: 8,
    backgroundColor: '#667eea',
    borderRadius: 4,
  },
  statRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 18,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    color: '#8c8c8c',
    marginRight: 4,
  },
  statValue: {
    fontSize: 12,
    fontWeight: 700,
  },
  statDelta: {
    fontSize: 9,
    color: '#8c8c8c',
    marginLeft: 4,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  badge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 9,
    marginRight: 6,
    marginBottom: 4,
  },
  assigneeBlock: {
    marginBottom: 10,
  },
  assigneeName: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 4,
  },
  statusBucket: {
    marginLeft: 8,
    marginBottom: 4,
  },
  miniBadge: {
    alignSelf: 'flex-start',
    paddingVertical: 1,
    paddingHorizontal: 6,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 8,
    marginBottom: 3,
  },
  item: {
    flexDirection: 'row',
    fontSize: 10,
    marginLeft: 12,
    marginBottom: 2,
  },
  itemRef: {
    color: '#667eea',
    fontWeight: 500,
    marginRight: 4,
  },
  flagCard: {
    marginBottom: 10,
    padding: 8,
    backgroundColor: '#fafafa',
    borderRadius: 6,
    borderLeftWidth: 3,
  },
  flagTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 4,
  },
  flagItem: {
    fontSize: 9,
    marginBottom: 2,
  },
  flagItemTitle: {
    fontWeight: 500,
  },
  flagItemDesc: {
    fontSize: 8,
    color: '#8c8c8c',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 16,
  },
  col: {
    flex: 1,
  },
  alertInfo: {
    padding: 8,
    backgroundColor: '#e6f7ff',
    borderLeftWidth: 3,
    borderLeftColor: '#1890ff',
    fontSize: 10,
    marginBottom: 12,
  },
});

interface PdfCommonProps {
  projectCode: string;
  projectName: string;
  totalIssues: number;
  inSprint: number;
  outSprint: number;
  inSprintDelta?: number;
  outSprintDelta?: number;
  sprintName: string | null;
  sprintCompleted: number;
  sprintTotal: number;
  sprintPercent: number;
  statusCounts: Record<string, number>;
  statusDeltas?: Record<string, number>;
  breakdown: any;
  redFlags: any;
  thresholds: any;
}

interface DailyPdfProps extends PdfCommonProps {
  mode: 'daily';
  date: string;
  prevDate?: string;
}

interface SprintPdfProps extends PdfCommonProps {
  mode: 'sprint';
  currentSprintName: string | null;
  periodFrom: string;
  prevSprintName?: string | null;
  prevReleaseDate?: string;
}

type PdfProps = DailyPdfProps | SprintPdfProps;

function delta(d: number | undefined): string {
  if (d === undefined || d === 0) return '';
  return ` (${d > 0 ? '+' : '−'}${Math.abs(d)})`;
}

function Badge({ statusKey, count, deltaVal }: { statusKey: string; count: number; deltaVal?: number }) {
  const colors = STATUS_COLORS[statusKey] ?? STATUS_COLORS.BACKLOG;
  return (
    <Text
      style={[
        styles.badge,
        { backgroundColor: colors.bg, color: colors.fg, borderColor: colors.border },
      ]}
    >
      {STATUS_LABELS_RU[statusKey] ?? statusKey}: {count}
      {delta(deltaVal)}
    </Text>
  );
}

export function StatisticsPdfDocument(props: PdfProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <Text style={styles.title}>
          Статистика · <Text style={styles.titleAccent}>{props.projectCode}</Text>
        </Text>
        <Text style={styles.subtitle}>Проект: {props.projectName}</Text>
        {props.mode === 'daily' && (
          <Text style={styles.subtitle}>Дата: {props.date}</Text>
        )}
        {props.mode === 'sprint' && (
          <>
            <Text style={styles.subtitle}>Текущий спринт: {props.currentSprintName ?? '—'}</Text>
            {!props.prevSprintName && (
              <Text style={styles.subtitle}>
                Первый спринт · период с {props.periodFrom}
              </Text>
            )}
          </>
        )}

        <View style={styles.divider} />

        {/* Sprint progress + stats */}
        {props.sprintName && (
          <View style={styles.sprintLine}>
            <Text style={{ fontWeight: 700 }}>{props.sprintName}</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${props.sprintPercent}%` }]} />
            </View>
            <Text>
              {props.sprintCompleted}/{props.sprintTotal} ({props.sprintPercent}%)
            </Text>
          </View>
        )}

        <View style={styles.statRow}>
          <View style={styles.stat}>
            <Text style={styles.statLabel}>Вопросов в спринте:</Text>
            <Text style={styles.statValue}>{props.inSprint}</Text>
            <Text style={styles.statDelta}>{delta(props.inSprintDelta)}</Text>
          </View>
          {props.mode === 'daily' && (
            <View style={styles.stat}>
              <Text style={styles.statLabel}>Вопросов вне спринта:</Text>
              <Text style={styles.statValue}>{props.outSprint}</Text>
              <Text style={styles.statDelta}>{delta(props.outSprintDelta)}</Text>
            </View>
          )}
        </View>

        {/* Status badges */}
        {Object.keys(props.statusCounts).length > 0 && (
          <View style={styles.badgesRow}>
            {STATUS_ORDER.filter((s) => (props.statusCounts[s] ?? 0) > 0).map((s) => (
              <Badge
                key={s}
                statusKey={s}
                count={props.statusCounts[s]}
                deltaVal={props.statusDeltas?.[s]}
              />
            ))}
          </View>
        )}

        <View style={styles.divider} />

        {/* Распределение задач */}
        <Text style={styles.sectionHeader}>Распределение задач</Text>
        {props.breakdown?.active?.length > 0 ? (
          props.breakdown.active.map((g: any) => (
            <View key={g.userId ?? g.name} style={styles.assigneeBlock}>
              <Text style={styles.assigneeName}>{g.name}</Text>
              {g.buckets.map((b: any) => {
                const colors = STATUS_COLORS[b.status] ?? STATUS_COLORS.BACKLOG;
                return (
                  <View key={b.status} style={styles.statusBucket}>
                    <Text
                      style={[
                        styles.miniBadge,
                        { backgroundColor: colors.bg, color: colors.fg, borderColor: colors.border },
                      ]}
                    >
                      {b.statusLabel}
                    </Text>
                    {b.items.map((item: any) => (
                      <Text key={item.issueId} style={styles.item}>
                        <Text style={styles.itemRef}>{item.ref}</Text>
                        {' '}{item.name}
                      </Text>
                    ))}
                  </View>
                );
              })}
            </View>
          ))
        ) : (
          <Text style={styles.subtitle}>—</Text>
        )}

        {/* Бэклог спринта */}
        {props.breakdown?.backlog?.length > 0 && (
          <>
            <Text style={[styles.sectionHeader, { marginTop: 12 }]}>
              Бэклог спринта ({props.breakdown.backlogTotal})
            </Text>
            {props.breakdown.backlog.map((g: any) => (
              <View key={g.userId ?? g.name} style={styles.assigneeBlock}>
                <Text style={styles.assigneeName}>{g.name}:</Text>
                {(g.buckets[0]?.items ?? []).map((item: any) => (
                  <Text key={item.issueId} style={styles.item}>
                    <Text style={styles.itemRef}>{item.ref}</Text>
                    {' '}{item.name}
                  </Text>
                ))}
              </View>
            ))}
          </>
        )}

        {/* Требует внимания (внизу) */}
        <View style={styles.divider} />
        <Text style={styles.sectionHeader}>Требует внимания</Text>
        <FlagCards flags={props.redFlags} thresholds={props.thresholds} />
      </Page>
    </Document>
  );
}

function FlagCards({ flags, thresholds }: { flags: any; thresholds: any }) {
  const sections: Array<{ title: string; color: string; items: Array<{ title: string; desc: string }> }> = [];

  if (flags.staleIssues?.length) {
    sections.push({
      title: `Застрявшие >${thresholds.staleDays}д (${flags.staleIssues.length})`,
      color: '#fa8c16',
      items: flags.staleIssues.map((s: any) => ({
        title: `[${s.ref}] ${s.name}`,
        desc: `${s.executor || '—'} · ${s.daysSinceUpdate}д · ${s.status || '—'}`,
      })),
    });
  }
  if (flags.reopens?.length) {
    sections.push({
      title: `Переоткрытые (${flags.reopens.length})`,
      color: '#722ed1',
      items: flags.reopens.map((r: any) => ({
        title: `[${r.ref}] ${r.name}`,
        desc: `${r.fromStatus} → ${r.toStatus} · ${r.date} · ${r.by}`,
      })),
    });
  }
  if (flags.newBugs?.length) {
    sections.push({
      title: `Новые баги (${flags.newBugs.length})`,
      color: '#cf1322',
      items: flags.newBugs.map((b: any) => ({
        title: `[${b.ref}] ${b.name}`,
        desc: `${b.executor || '—'} · ${b.createdAt}`,
      })),
    });
  }
  if (flags.escalations?.length) {
    sections.push({
      title: `Эскалации (${flags.escalations.length})`,
      color: '#ff4d4f',
      items: flags.escalations.map((e: any) => ({
        title: `[${e.ref}] ${e.name}`,
        desc: `→ ${e.toProject} · ${e.date}`,
      })),
    });
  }
  if (flags.overloadedUsers?.length) {
    sections.push({
      title: `Перегруз >${thresholds.overload} (${flags.overloadedUsers.length})`,
      color: '#fa541c',
      items: flags.overloadedUsers.map((u: any) => ({
        title: u.name,
        desc: `${u.activeCount} активных задач`,
      })),
    });
  }
  if (flags.idleUsers?.length) {
    sections.push({
      title: `Простой (${flags.idleUsers.length})`,
      color: '#8c8c8c',
      items: flags.idleUsers.map((u: any) => ({
        title: u.name,
        desc: u.reason,
      })),
    });
  }
  if (flags.frozenIssues?.length) {
    sections.push({
      title: `Заморожено >3д (${flags.frozenIssues.length})`,
      color: '#13c2c2',
      items: flags.frozenIssues.map((f: any) => ({
        title: `[${f.ref}] ${f.name}`,
        desc: `${f.executor || '—'} · ${f.daysFrozen}д`,
      })),
    });
  }
  if (flags.multiSprintIssues?.length) {
    sections.push({
      title: `Кочующие ≥${thresholds.multiSprint} спринтов (${flags.multiSprintIssues.length})`,
      color: '#eb2f96',
      items: flags.multiSprintIssues.map((m: any) => ({
        title: `[${m.ref}] ${m.name}`,
        desc: `${m.sprintCount} спринтов · ${m.status || '—'}`,
      })),
    });
  }
  if (flags.closedNoDone?.length) {
    sections.push({
      title: `Закрыто без исполнения (${flags.closedNoDone.length})`,
      color: '#595959',
      items: flags.closedNoDone.map((c: any) => ({
        title: `[${c.ref}] ${c.name}`,
        desc: `${c.by || '—'}${c.closedAt ? ' · ' + c.closedAt : ''}`,
      })),
    });
  }

  if (sections.length === 0) {
    return <Text style={styles.subtitle}>Редфлагов не обнаружено</Text>;
  }

  return (
    <>
      {sections.map((s, i) => (
        <View key={i} style={[styles.flagCard, { borderLeftColor: s.color }]}>
          <Text style={styles.flagTitle}>{s.title}</Text>
          {s.items.slice(0, 8).map((item, j) => (
            <View key={j} style={{ marginBottom: 3 }}>
              <Text style={styles.flagItemTitle}>{item.title}</Text>
              <Text style={styles.flagItemDesc}>{item.desc}</Text>
            </View>
          ))}
          {s.items.length > 8 && (
            <Text style={styles.flagItemDesc}>… и ещё {s.items.length - 8}</Text>
          )}
        </View>
      ))}
    </>
  );
}
