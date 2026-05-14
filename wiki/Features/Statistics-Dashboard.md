# Statistics Dashboard

**Status**: Production
**Added**: 2026-05-15
**Route**: `/projects/:projectId/statistics`

---

## Назначение

Страница для руководителя проекта. Показывает:
- Прогресс текущего спринта (progress bar)
- Распределение задач по исполнителям
- Бэклог спринта
- «Требует внимания» — список редфлагов (потенциальные проблемы)
- Сравнение с прошлым днём (daily mode) или прошлым релизом (sprint mode)
- Кнопка «Скачать PDF» — выгрузка отчёта в формате A4

Замена внешних джира-скриптов, генерировавших ручные ежедневные отчёты.

---

## Режимы

### За день (`mode: daily`)
- DatePicker (нельзя выбрать будущую дату)
- Снапшот на конец выбранного дня
- Дельты счётчиков vs предыдущий день (`±N`)
- Endpoint: `GET /api/reports/projects/:projectId/daily?date=YYYY-MM-DD`

### За спринт (`mode: sprint`)
- Без пикера, всегда текущий активный спринт (фильтр `is_in_sprint=true`)
- Период: от `previousSprintRelease.release_date` (или `project.created_at` если релизов нет) до сейчас
- Сравнение с прошлым `SprintRelease`: total, completed, %, bugs, status snapshot (из `SprintIssue.status_at_pack`)
- Если релизов нет → Alert «Первый спринт»
- Endpoint: `GET /api/reports/projects/:projectId/sprint`

---

## Редфлаги

| Флаг | Логика | Порог |
|---|---|---|
| **Застрявшие** | активный статус (PROGRESS/REVIEW/TEST) + последний апдейт `> N` дней назад | `STALE_DAYS_DEFAULT=3` |
| **Переоткрытые** | переход из DONE/CLOSED → активный статус в периоде | — |
| **Новые баги** | `issue_type=BUG`, `created_at` в периоде | — |
| **Эскалации** | ESCALATED-связи `created_at` в периоде, источник — этот проект | — |
| **Перегруз** | executor (по last update author) с >N активных задач | `OVERLOAD_THRESHOLD_DEFAULT=5` |
| **Простой** | executor проекта без апдейтов в периоде | — |
| **Заморожено** | статус FROZEN, длительность ≥ N дней | `FROZEN_DAYS_DEFAULT=3` |
| **Кочующие** | задача в ≥N разных `SprintRelease` (+1 если is_in_sprint), исключая DONE/CLOSED | `MULTI_SPRINT_THRESHOLD_DEFAULT=3` |
| **Закрыто без исполнения** | текущий статус CLOSED, в истории нет DONE | — |

Категории с нулём не показываются. Если все нули → «Редфлагов не обнаружено».

---

## Распределение задач

Группировка by executor → by status → list:

```
👤 Иван Иванов
  В работе
     • [PROJ-1] ...
  Исполнено
     • [PROJ-2] ...
```

**Executor для breakdown** = `issue.responsibles[0]?.user` (соответствует тому что показывает project details). Если responsibles пуст → группа «Без исполнителя».

**Executor для редфлагов** = `lastUpdate.author ?? responsibles[0].user ?? null` (для stale/overload/idle).

Бэклог спринта (status=BACKLOG) выносится в отдельный блок с total-счётчиком.

---

## Auto-Add to Sprint

При создании новой `IssueUpdate` на задаче не в спринте:
1. Backend: `issueUpdateService.createUpdate()` устанавливает `issue.is_in_sprint=true` если `!completed_in_sprint`
2. Response DTO: `issue_is_in_sprint: true`
3. Frontend: `IssueTableContainer` синхронизирует локальный state

Логика: «работа над задачей = задача в спринте». Уменьшает ручное управление флагом.

---

## PDF Export

Технология: `@react-pdf/renderer` (frontend, client-side blob generation).

Шрифт: Roboto (Apache 2.0) подгружается из `cdn.jsdelivr.net/gh/googlefonts/roboto`.

Структура:
1. Шапка (проект, дата/спринт)
2. Sprint progress bar + counters
3. Status badges (цвета из `getStatusInfo`)
4. Распределение задач
5. Бэклог спринта
6. Требует внимания (внизу, одной колонкой)

Имя файла: `report-CODE-YYYY-MM-DD.pdf` (daily) или `report-CODE-sprint.pdf`.

---

## Ключевые файлы

| Слой | Путь |
|---|---|
| Backend service | `backend/src/services/reportService.ts` |
| Backend routes | `backend/src/routes/reports.ts` |
| Frontend page | `frontend/src/pages/StatisticsDashboard.tsx` |
| Frontend PDF | `frontend/src/utils/StatisticsPdfDocument.tsx` |
| API client | `frontend/src/services/api.ts` (`reportAPI`) |
| Route registration | `backend/src/index.ts`, `frontend/src/App.tsx` |

---

## Связанные сущности

- [[Entities/Issue]]
- [[Entities/IssueUpdate]]
- [[Entities/IssueProject]] — для ORIGIN/ESCALATED link types
- `SprintRelease`, `SprintIssue` — для сравнения с прошлым релизом
- `IssueResponsible` — основной источник executor

---

## Перформанс-заметки

- При большом проекте (>5k активных задач) tянется вся история `IssueUpdate` по `issue_id IN (...)`. Для оптимизации:
  - Добавить индекс `issue_updates(issue_id, created_at DESC)`
  - Денормализовать `last_status`, `last_executor_id` на Issue
  - SQL агрегации вместо JS-обработки

- Daily mode вызывает `dashboard()` дважды (для текущего и предыдущего дня) — для daily delta. Можно кэшировать прошлые дни.

- PDF генерация client-side, при первой генерации шрифт грузится из CDN (~1с задержка).
