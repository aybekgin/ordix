// SPDX-License-Identifier: AGPL-3.0-only

import React from 'react';
import { Collapse } from 'antd';
import { useTranslation } from 'react-i18next';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { DailyUpdate, StatusType } from '../types';
import { getStatusColor, getStatusLabel, getStatusScore, STATUS_COLORS } from '../utils/statusColors';

interface IssueChartPanelProps {
  updates: DailyUpdate[];
}

const CustomTooltip = ({ active, payload }: any) => {
  const { t } = useTranslation();
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div
        style={{
          backgroundColor: '#fff',
          border: '1px solid #d9d9d9',
          borderRadius: '4px',
          padding: '12px',
          maxWidth: '300px',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: '8px' }}>{data.date}</div>
        <div style={{ marginBottom: '4px' }}>
          <span style={{ color: '#666' }}>{t('common.status')}: </span>
          <span style={{ color: data.color, fontWeight: 600 }}>{data.status}</span>
        </div>
        <div style={{ marginBottom: '4px' }}>
          <span style={{ color: '#666' }}>{t('chart.healthTrend')}: </span>
          <span style={{ fontWeight: 600 }}>{data.score}</span>
        </div>
        <div style={{ marginBottom: '4px' }}>
          <span style={{ color: '#666' }}>{t('chart.updateNum')}: </span>
          <span style={{ fontWeight: 600 }}>{data.index}</span>
        </div>
        <div style={{ marginBottom: '4px' }}>
          <span style={{ color: '#666' }}>{t('chart.daysSince')}: </span>
          <span style={{ fontWeight: 600, color: data.daysSinceLastUpdate > 7 ? '#ff4d4f' : '#52c41a' }}>
            {data.daysSinceLastUpdate === 0 ? t('chart.firstUpdate') : t('chart.daysShort', { count: data.daysSinceLastUpdate })}
          </span>
        </div>
        {data.comment && (
          <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #f0f0f0' }}>
            <div style={{ color: '#666', fontSize: '12px', marginBottom: '4px' }}>{t('chart.comment')}:</div>
            <div style={{ fontSize: '13px', lineHeight: '1.5' }}>{data.comment}</div>
          </div>
        )}
      </div>
    );
  }
  return null;
};

export default function IssueChartPanel({ updates }: IssueChartPanelProps) {
  const { t, i18n } = useTranslation();
  // Берём все комментарии и сортируем их по createdAt (включая время)
  const sortedUpdates = [...updates]
    .sort((a, b) => {
      // Используем createdAt если доступно, иначе используем date
      const dateA = a.createdAt ? new Date(a.createdAt) : (a.date === 'today' ? new Date() : new Date(a.date));
      const dateB = b.createdAt ? new Date(b.createdAt) : (b.date === 'today' ? new Date() : new Date(b.date));
      return dateA.getTime() - dateB.getTime();
    });

  if (sortedUpdates.length === 0) {
    return (
      <div style={{ padding: '16px', textAlign: 'center', color: '#999' }}>
        {t('chart.empty')}
      </div>
    );
  }

  // Готовим данные для графика
  const chartData = sortedUpdates.map((update, index) => {
    const statusType = (update.statusType || 'BACKLOG') as StatusType;

    // Форматируем дату и время
    let displayDate = update.date === 'today' ? t('chart.today') : update.date;
    if (update.createdAt) {
      const dateTime = new Date(update.createdAt);
      const timeStr = dateTime.toLocaleTimeString(i18n.language === 'kk' ? 'kk-KZ' : 'ru-RU', { hour: '2-digit', minute: '2-digit' });
      displayDate = `${displayDate} ${timeStr}`;
    }

    // Вычисляем количество дней с прошлого обновления
    let daysSinceLastUpdate = 0;
    if (index > 0) {
      const currentDate = update.createdAt
        ? new Date(update.createdAt)
        : (update.date === 'today' ? new Date() : new Date(update.date));
      const previousUpdate = sortedUpdates[index - 1];
      const previousDate = previousUpdate.createdAt
        ? new Date(previousUpdate.createdAt)
        : (previousUpdate.date === 'today' ? new Date() : new Date(previousUpdate.date));

      const diffInMs = currentDate.getTime() - previousDate.getTime();
      daysSinceLastUpdate = Math.round(diffInMs / (1000 * 60 * 60 * 24));
    }

    return {
      index: index + 1,
      date: displayDate,
      score: getStatusScore(statusType),
      status: getStatusLabel(statusType),
      statusType: statusType,
      color: getStatusColor(statusType),
      comment: update.comment || '',
      daysSinceLastUpdate: daysSinceLastUpdate,
    };
  });

  // Подсчитываем количество каждого статуса
  const statusCounts = sortedUpdates.reduce((acc, update) => {
    const status = (update.statusType || 'BACKLOG') as StatusType;
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statsSummary = Object.entries(statusCounts).map(([status, count]) => ({
    status: getStatusLabel(status as StatusType),
    count,
    color: getStatusColor(status as StatusType),
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '16px 0' }}>
      {/* Статистика по статусам */}
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        {statsSummary.map((stat) => (
          <div
            key={stat.status}
            style={{
              padding: '8px 12px',
              backgroundColor: stat.color,
              color: stat.status === t('status.FROZEN') ? '#333' : '#fff',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: 500,
            }}
          >
            {stat.status}: {stat.count}
          </div>
        ))}
      </div>

      {/* График */}
      <div style={{ width: '100%', height: '300px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 0, bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis
              dataKey="date"
              angle={-45}
              textAnchor="end"
              height={80}
              tick={{ fontSize: 12 }}
            />
            <YAxis
              yAxisId="left"
              label={{ value: t('chart.healthTrend'), angle: -90, position: 'insideLeft' }}
              tick={{ fontSize: 12 }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              label={{ value: t('chart.daysBetween'), angle: 90, position: 'insideRight' }}
              tick={{ fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              verticalAlign="top"
              height={36}
              wrapperStyle={{ paddingBottom: '16px' }}
            />

            {/* Столбцы для дней с прошлого обновления */}
            <Bar yAxisId="right" dataKey="daysSinceLastUpdate" fill="#ff9c6e" name={t('chart.daysSinceUpdate')} />

            {/* Линия для тренда здоровья */}
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="score"
              stroke="#1890ff"
              strokeWidth={3}
              dot={(props) => {
                const { cx, cy, payload } = props;
                return (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill={payload.color}
                    stroke="#fff"
                    strokeWidth={2}
                  />
                );
              }}
              activeDot={{ r: 7 }}
              name={t('chart.healthTrend')}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Легенда со значениями статусов - спойлер */}
      <Collapse
        ghost
        items={[
          {
            key: '1',
            label: <span style={{ fontWeight: 600, fontSize: '12px' }}>{t('chart.statusValues')}</span>,
            children: (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px' }}>
                <div>
                  <span style={{ color: STATUS_COLORS.DONE, fontWeight: 600 }}>●</span> {t('status.DONE')} = 3
                </div>
                <div>
                  <span style={{ color: STATUS_COLORS.TEST, fontWeight: 600 }}>●</span> {t('status.TEST')} = 2
                </div>
                <div>
                  <span style={{ color: STATUS_COLORS.REVIEW, fontWeight: 600 }}>●</span> {t('status.REVIEW')} = 1.5
                </div>
                <div>
                  <span style={{ color: STATUS_COLORS.PROGRESS, fontWeight: 600 }}>●</span> {t('status.PROGRESS')} = 1
                </div>
                <div>
                  <span style={{ color: STATUS_COLORS.FROZEN, fontWeight: 600 }}>●</span> {t('status.FROZEN')} = 0.5
                </div>
                <div>
                  <span style={{ color: STATUS_COLORS.BACKLOG, fontWeight: 600 }}>●</span> {t('status.BACKLOG')} = 0
                </div>
                <div>
                  <span style={{ color: STATUS_COLORS.CLOSED, fontWeight: 600 }}>●</span> {t('status.CLOSED')} = 0
                </div>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
