import React from 'react';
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

interface DailyUpdate {
  id?: string;
  date: string;
  comment: string;
  statusType?: string;
  originalComment?: string;
  responsibles?: { id: string; name: string; account: string }[];
}

interface IssueChartPanelProps {
  updates: DailyUpdate[];
}

// Конвертируем статус в числовое значение для линии тренда
const getStatusScore = (statusType: string | undefined): number => {
  switch (statusType) {
    case 'IMPROVEMENT':
      return 3; // Улучшение
    case 'NORMAL':
      return 2; // Обычное
    case 'FROZEN':
      return 1; // Заморожено
    case 'DECLINE':
      return -1; // Ухудшение
    case 'CLOSED':
      return 2; // Закрыто (успех)
    case 'DONE':
      return 3; // Исполнено (успех)
    case 'REVIEW':
      return 2; // На рассмотрение
    case 'TEST':
      return 2; // На тестировании
    case 'PROGRESS':
      return 2; // В работе
    case 'BACKLOG':
      return 1; // Бэклог
    default:
      return 2;
  }
};

const getStatusColor = (statusType: string | undefined): string => {
  switch (statusType) {
    case 'IMPROVEMENT':
      return '#52c41a'; // зелёный
    case 'NORMAL':
      return '#1890ff'; // синий
    case 'CLOSED':
      return '#722ed1'; // фиолетовый
    case 'FROZEN':
      return '#d4d4d8'; // серый
    case 'DECLINE':
      return '#f5222d'; // красный
    case 'DONE':
      return '#27ae60'; // темно-зеленый
    case 'REVIEW':
      return '#f57c00'; // оранжевый
    case 'TEST':
      return '#7b1fa2'; // фиолетовый
    case 'PROGRESS':
      return '#0277bd'; // голубой
    case 'BACKLOG':
      return '#616161'; // серый
    default:
      return '#1890ff';
  }
};

const getStatusLabel = (statusType: string | undefined): string => {
  switch (statusType) {
    case 'IMPROVEMENT':
      return 'Улучшение';
    case 'NORMAL':
      return 'Обычное';
    case 'CLOSED':
      return 'Закрыто';
    case 'FROZEN':
      return 'Заморожено';
    case 'DECLINE':
      return 'Ухудшение';
    case 'DONE':
      return 'Исполнено';
    case 'REVIEW':
      return 'На рассмотрение';
    case 'TEST':
      return 'На тестировании';
    case 'PROGRESS':
      return 'В работе';
    case 'BACKLOG':
      return 'Бэклог';
    default:
      return 'Неизвестно';
  }
};

export default function IssueChartPanel({ updates }: IssueChartPanelProps) {
  // Берём последние 7 комментариев
  const last7Updates = [...updates]
    .sort((a, b) => {
      const dateA = a.date === 'today' ? new Date() : new Date(a.date);
      const dateB = b.date === 'today' ? new Date() : new Date(b.date);
      return dateA.getTime() - dateB.getTime();
    })
    .slice(-7);

  if (last7Updates.length === 0) {
    return (
      <div style={{ padding: '16px', textAlign: 'center', color: '#999' }}>
        Нет комментариев для отображения динамики
      </div>
    );
  }

  // Готовим данные для графика
  const chartData = last7Updates.map((update, index) => {
    const statusType = update.statusType || 'NORMAL';
    return {
      index: index + 1,
      date: update.date === 'today' ? 'Сегодня' : update.date,
      score: getStatusScore(statusType),
      status: getStatusLabel(statusType),
      statusType: statusType,
      color: getStatusColor(statusType),
    };
  });

  // Подсчитываем количество каждого статуса
  const statusCounts = last7Updates.reduce((acc, update) => {
    const status = update.statusType || 'NORMAL';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statsSummary = Object.entries(statusCounts).map(([status, count]) => ({
    status: getStatusLabel(status),
    count,
    color: getStatusColor(status),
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
              color: stat.status === 'Заморожено' ? '#333' : '#fff',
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
              label={{ value: 'Тренд здоровья', angle: -90, position: 'insideLeft' }}
              tick={{ fontSize: 12 }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              label={{ value: 'Количество обновлений', angle: 90, position: 'insideRight' }}
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #d9d9d9',
                borderRadius: '4px',
              }}
              formatter={(value: any, name: string) => {
                if (name === 'score') {
                  return [value, 'Тренд здоровья'];
                }
                return [value, name];
              }}
            />
            <Legend
              verticalAlign="top"
              height={36}
              wrapperStyle={{ paddingBottom: '16px' }}
            />

            {/* Столбцы для количества обновлений */}
            <Bar yAxisId="right" dataKey="index" fill="#e8e8e8" name="№ обновления" />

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
              name="Тренд здоровья"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Легенда со значениями статусов */}
      <div
        style={{
          padding: '12px',
          backgroundColor: '#f5f5f5',
          borderRadius: '4px',
          fontSize: '12px',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: '8px' }}>Значения статусов:</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div>
            <span style={{ color: '#52c41a', fontWeight: 600 }}>●</span> Улучшение = +3
          </div>
          <div>
            <span style={{ color: '#722ed1', fontWeight: 600 }}>●</span> Закрыто = +2
          </div>
          <div>
            <span style={{ color: '#1890ff', fontWeight: 600 }}>●</span> Обычное = +2
          </div>
          <div>
            <span style={{ color: '#d4d4d8', fontWeight: 600 }}>●</span> Заморожено = +1
          </div>
          <div>
            <span style={{ color: '#f5222d', fontWeight: 600 }}>●</span> Ухудшение = -1
          </div>
        </div>
      </div>
    </div>
  );
}
