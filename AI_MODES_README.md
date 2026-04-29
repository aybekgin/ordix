# AI Modes Quick Reference

Ordix использует три режима работы с Claude Code для разных типов задач.

## Режимы работы

### 🏗️ AI Architect Mode

**Файл:** `CLAUDE_ARCHITECT.md`

**Когда использовать:**
- Проектирование новых фич
- Реализация кода
- Исправление багов
- Архитектурные решения
- Рефакторинг

**Как активировать в новой сессии:**
```
Работай в AI Architect Mode по CLAUDE_ARCHITECT.md
```

**Пример задачи:**
```
Проанализируй эту фичу в AI Architect Mode, потом предложи план реализации.
```

**Что делает режим:**
1. Impact analysis перед изменениями
2. Предложение вариантов решения с trade-offs
3. Реализация кода
4. Проверки (lint, typecheck, build)
5. Обновление wiki при изменении модели
6. Создание ADR для важных решений
7. Отчет об изменениях и рисках

### 📚 Wiki Maintenance Mode

**Файл:** `CLAUDE_WIKI.md`

**Когда использовать:**
- Проверка wiki на ошибки
- Поиск битых ссылок
- Обновление индекса wiki
- Реорганизация структуры
- Синхронизация wiki с кодом

**Как активировать в новой сессии:**
```
Работай в Wiki Maintenance Mode по CLAUDE_WIKI.md
```

**Пример задачи:**
```
Проверь wiki на битые ссылки и несоответствия с кодом.
```

**Что делает режим:**
1. Linting структуры wiki
2. Проверка broken links
3. Проверка consistency
4. Обновление wiki/index.md
5. Synthesis информации (не copy-paste)

### 🔮 Predictive Architecture Mode

**Файл:** `CLAUDE_PREDICTIVE.md`

**Когда использовать:**
- Планирование новых фич (ПЕРЕД реализацией)
- Добавление новых entities
- Изменения permissions/security
- Миграции с изменением данных
- Изменения API contracts

**Как активировать в новой сессии:**
```
Работай в Predictive Architecture Mode. Сначала risk map, потом реализация.
```

**Пример задачи:**
```
Добавь систему шаблонов для задач. Работай в Predictive Mode.
```

**Что делает режим:**
1. **Predictive Risk Map** (перед кодом):
   - Анализ 7 категорий рисков (domain model, security, API, state, DB, scaling, DX)
   - Вероятность × Влияние каждого риска
   - Preventive actions для каждого риска
   - Go/No-Go решение
2. **Реализация** с применением preventive actions
3. **Risk Closure Report** (после кода):
   - Какие риски предотвращены
   - Какие риски остались
   - Что протестировано
   - Follow-up backlog

**Ordix Red Flags** (автоматически проверяет):
- Multi-tenancy isolation (nullable company_id)
- Issue hierarchy cycles
- React Query cache invalidation
- Frontend/backend type drift
- Keycloak role mapping
- List endpoints без pagination

## Быстрый выбор режима

| Задача | Режим |
|--------|-------|
| **Спланировать** новую фичу | **Predictive Mode** → Architect Mode |
| Добавить новую entity | **Predictive Mode** → Architect Mode |
| Изменить permissions | **Predictive Mode** → Architect Mode |
| Добавить новую фичу | AI Architect Mode |
| Исправить баг | AI Architect Mode |
| Изменить архитектуру | AI Architect Mode |
| Рефакторинг кода | AI Architect Mode |
| Проверить wiki на ошибки | Wiki Maintenance Mode |
| Обновить wiki index | Wiki Maintenance Mode |
| Найти битые ссылки | Wiki Maintenance Mode |
| Реорганизовать wiki | Wiki Maintenance Mode |

## Принципы всех режимов

**Общий принцип:**
- **Код** = источник истины (source of truth)
- **Wiki** = модель понимания (model of understanding)
- **ADR** = история решений (decision history)

**Predictive Architecture Mode:**
- Предотвращать баги ДО появления в коде
- Risk Map → Approval → Implementation → Closure Report
- Focus на high-impact risks (security, data integrity, multi-tenancy)
- Pragmatism over perfection (не блокировать гипотетическими рисками)

**AI Architect Mode:**
- Сначала анализ, потом код
- Impact analysis обязателен
- Проверки после изменений
- Синхронизация wiki при изменении модели

**Wiki Maintenance Mode:**
- Wiki должна отражать код
- Synthesis, не documentation
- Проактивное обслуживание
- Глубина важнее объема

## Workflow Integration

### Для новых фич (рекомендуется):

1. **Predictive Mode**: Генерация Risk Map
2. **User approval**: Go/No-Go решение
3. **Architect Mode**: Реализация с preventive actions
4. **Predictive Mode**: Risk Closure Report
5. **Wiki Mode**: Периодический lint

### Для багфиксов и рефакторингов:

1. **Architect Mode**: Пользователь просит фикс
2. **Architect Mode**: Impact analysis + реализация
3. **Architect Mode**: Обновление wiki (если модель изменилась)
4. **Wiki Mode**: Периодическая проверка wiki

## ADR (Architecture Decision Records)

**Когда создавать ADR:**
- Изменение auth/security модели
- Изменение permissions/RBAC
- Значительные изменения database schema
- Breaking changes в API
- Изменение state management подхода
- Новые интеграции
- Migration strategy

**Где хранятся ADR:**
```
wiki/pages/Decisions/ADR-XXX-название-решения.md
```

## Полезные команды

### Для проверки изменений

```bash
# Lint всего проекта
npm run lint

# TypeScript проверка frontend
npm run typecheck --workspace=frontend

# Build всего проекта
npm run build
```

### Для работы с wiki

```bash
# Проверить структуру wiki
ls -R wiki/

# Найти все markdown файлы
find wiki/ -name "*.md"

# Поиск битых ссылок вручную
grep -r "\[.*\](.*)" wiki/pages/
```

## Дополнительные ресурсы

- `CLAUDE.md` - общий обзор проекта Ordix
- `CLAUDE_ARCHITECT.md` - полная инструкция AI Architect Mode
- `CLAUDE_WIKI.md` - полная инструкция Wiki Maintenance Mode
- `CLAUDE_PREDICTIVE.md` - полная инструкция Predictive Architecture Mode
- `wiki/index.md` - индекс всех wiki страниц
- `wiki/log.md` - история изменений wiki
- `wiki/active.md` - текущая активная задача (session continuity)
