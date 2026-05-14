# Active Work

**Last Updated:** 2026-05-15
**Active Session:** Yes

---

## Current Task

**Statistics Dashboard** (Started: 2026-05-14, Completed: 2026-05-15)

✅ **COMPLETED** — страница статистики проекта с редфлагами + PDF-выгрузка.

**What was implemented:**

1. **Backend** (backend/src/):
   - `services/reportService.ts` — `ReportService` с методами `daily(projectId, date)` и `sprint(projectId)`
   - `routes/reports.ts` — endpoints:
     - `GET /api/reports/projects/:projectId/daily?date=YYYY-MM-DD`
     - `GET /api/reports/projects/:projectId/sprint`
   - Multi-tenancy через `requireProjectAccess`
   - Регистрация в `index.ts`

2. **Frontend** (frontend/src/):
   - `pages/StatisticsDashboard.tsx` — страница «Статистика»
   - `utils/StatisticsPdfDocument.tsx` — компонент PDF через `@react-pdf/renderer`
   - `services/api.ts` — `reportAPI.daily()`, `reportAPI.sprint()`
   - Маршрут `/projects/:projectId/statistics` в `App.tsx`
   - Кнопка «Статистика» в шапке ProjectDetailsPage

3. **Auto-add to sprint on update** (issueUpdateService.ts):
   - При создании IssueUpdate если `!issue.is_in_sprint && !issue.completed_in_sprint` → `is_in_sprint = true`
   - DTO возвращает `issue_is_in_sprint` для синхронизации UI

4. **Cleanup**: removed deprecated `Issue.assignee_id` field
   - Migration `1778620000000-RemoveAssigneeFromIssues.ts`
   - Entity, DTO, services, routes очищены
   - executor = `responsibles[0].user` (без fallback)

**Категории редфлагов:**
- Застрявшие (>3д без апдейта в активном статусе)
- Переоткрытые (DONE/CLOSED → активный статус)
- Новые баги (issue_type=BUG, created в периоде)
- Эскалации (ESCALATED-связи в периоде)
- Перегруз (>5 активных задач у executor)
- Простой (executor без апдейтов за период)
- Заморожено >3д
- Кочующие ≥3 спринтов (link-count to SprintIssue)
- Закрыто без исполнения (CLOSED без истории DONE)

**Sprint mode features:**
- Сравнение с прошлым SprintRelease (statusSnapshot из SprintIssue.status_at_pack)
- Дельты на бейджах статусов
- Filter `is_in_sprint=true`
- Период `previousRelease.release_date → now`

**UX-полировка:**
- 2-колоночный layout: распределение (left) + редфлаги (right)
- Прогресс-бар спринта в шапке
- Цвета статусов из `cellRenderers.getStatusInfo`
- Pill-форма для всех бейджей и кнопок
- Модалка деталей задачи (зеркало IssueTableRow modal)

**PDF (без эмодзи, одна колонка):**
- Roboto через jsDelivr CDN (кириллица)
- Шапка → Sprint progress → Status badges → Распределение → Бэклог → Требует внимания

**Removed:**
- `.txt` экспорт (PDF заменяет)
- `/api/reports/projects/:projectId/dashboard` endpoint
- `formatDailyText`, `formatSprintText`, etc.

---

## Interrupted Pipelines

(none)

---

## Next Steps

- Run migration: `cd backend && npm run migration:run`
- Manual test: открыть /projects/:id/statistics для проекта с задачами
- Manual test: создать апдейт на задаче не в спринте → проверить что бейдж «Спринт» появился
- Manual test: переключить за день/за спринт, скачать PDF
- При желании — индекс на `issue_updates(issue_id, created_at DESC)` для перфоманса
