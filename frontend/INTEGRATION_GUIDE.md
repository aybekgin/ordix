# Integration Guide: ProjectDetailsPage Refactoring

## 📋 Обзор

Это руководство описывает как интегрировать новые компоненты и hook в `ProjectDetailsPage`.

**Текущий размер:** 1968 строк
**Целевой размер:** ~700 строк (-64%)

---

## 🎯 Этап 1: Подготовка

### Шаг 1.1: Проверить типы и импорты

Все компоненты уже типизированы и готовы к использованию:
- ✅ IssueTableRow.tsx
- ✅ IssueCell.tsx
- ✅ StatusMenu.tsx
- ✅ ResponsibleList.tsx
- ✅ useCellEditor.ts hook

### Шаг 1.2: Убедиться что все компоненты экспортируются

```typescript
// frontend/src/components/index.ts (можно создать)
export { IssueTableRow } from './IssueTableRow';
export { IssueCell } from './IssueCell';
export { StatusMenu } from './StatusMenu';
export { ResponsibleList } from './ResponsibleList';
```

---

## 🔧 Этап 2: Интеграция IssueTableRow

### Что делать:

1. **Найти цикл рендеринга строк** (строка ~1040 в ProjectDetailsPage.tsx)
   ```typescript
   {[...issues]
     .map((issue, issueIndex, sortedIssues) => {
       // Тут большой блок JSX (строки 1040-1850)
     })}
   ```

2. **Заменить на новый компонент:**
   ```typescript
   {[...issues]
     .map((issue, issueIndex, sortedIssues) => (
       <IssueTableRow
         issue={issue}
         issueIndex={issueIndex}
         sortedIssues={sortedIssues}
         projectCode={projectCode}
         projectId={projectId}
         projectName={projectName}
         projectColumns={projectColumns}
         hiddenColumns={hiddenColumns}
         columnHeaders={columnHeaders}
         todayStr={todayStr}
         codeColumnWidth={codeColumnWidth}
         questionColumnWidth={questionColumnWidth}
         // UI state props
         editingCellKey={editingCellKey}
         editingDeadlineId={editingDeadlineId}
         statusMenuCellKey={statusMenuCellKey}
         // ... остальные props
       />
     ))}
   ```

### Результат:
- ❌ Удалить ~800 строк JSX из ProjectDetailsPage
- ✅ ProjectDetailsPage будет компактнее на 800 строк

---

## 🪝 Этап 3: Использование useCellEditor hook

### Что делать:

1. **Добавить hook в ProjectDetailsPage:**
   ```typescript
   import { useCellEditor } from '../hooks/useCellEditor';

   // В компоненте:
   const {
     handleCellChange,
     handleCellBlur,
     handlePaste,
     handleQuestionChange,
     handleStatusChange,
     handleSetResponsible,
     handleRemoveResponsible,
   } = useCellEditor();
   ```

2. **Заменить локальные функции:**
   ```typescript
   // Было:
   const handleCellChange = (issueId, date, value) => {
     // 30+ строк логики
   };

   // Стало:
   const { handleCellChange } = useCellEditor();
   ```

### Результат:
- ❌ Удалить ~300 строк логики из ProjectDetailsPage
- ✅ ProjectDetailsPage будет понятнее

---

## 📊 Этап 4: Структура пропсов

### Props для IssueTableRow:

```typescript
interface IssueTableRowProps {
  // Data
  issue: Issue;
  issueIndex: number;
  sortedIssues: Issue[];
  projectCode: string;
  projectId: string;
  projectName: string;
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  columnHeaders: Array<{ date: string | null; label: string }>;
  todayStr: string;
  codeColumnWidth: number;
  questionColumnWidth: number;

  // UI state
  editingCellKey: string | null;
  editingDeadlineId: string | null;
  statusMenuCellKey: string | null;
  editingResponsibleCellKey: string | null;
  hoveredCellKey: string | null;
  responsibleSearchInput: string;
  responsibleSearchResults: any[];
  selectedResponsibleIndex: number;

  // Refs
  textareaRefs: React.MutableRefObject<Record<string, HTMLTextAreaElement | null>>;
  dragListeners: Record<string, any>;

  // Handlers
  onCellChange: (issueId: string, date: string | null, value: string) => void;
  onCellBlur: (cellKey: string) => void;
  onPaste: (e: React.ClipboardEvent, issueId: string, date: string | null) => void;
  // ... остальные handlers
}
```

---

## 🧪 Этап 5: Тестирование после интеграции

### Проверить:

1. **Функциональность:**
   - ✅ Редактирование ячеек работает
   - ✅ Drag & drop работает
   - ✅ Статусы меняются
   - ✅ Ответственные добавляются/удаляются

2. **Производительность:**
   - ✅ Нет лишних re-renders
   - ✅ Компонент быстро загружается
   - ✅ Плавная прокрутка

3. **Типизация:**
   - ✅ Нет TypeScript ошибок
   - ✅ Все props правильно типизированы

---

## 📈 Ожидаемые результаты

### Размер файлов (до/после):

| Файл | До | После | Изменение |
|------|-------|-------|-----------|
| ProjectDetailsPage.tsx | 1968 | ~700 | -64% ✅ |
| IssueTableRow.tsx | - | 480 | +480 (новый) |
| IssueCell.tsx | - | 280 | +280 (новый) |
| StatusMenu.tsx | - | 95 | +95 (новый) |
| ResponsibleList.tsx | - | 145 | +145 (новый) |

**Итого:** 1968 строк → ~1800 строк (уменьшение, но добавлены компоненты для переиспользования)

### Преимущества:

- ✅ Лучшая читаемость
- ✅ Лучшая поддержка
- ✅ Лучшая тестируемость
- ✅ Переиспользуемые компоненты
- ✅ Понятнее бизнес-логика

---

## 🚀 Итоговый checklist

- [ ] Импортировать IssueTableRow в ProjectDetailsPage
- [ ] Заменить цикл рендеринга на IssueTableRow
- [ ] Добавить useCellEditor hook
- [ ] Заменить функции обработчиков на hook версии
- [ ] Провести тестирование функциональности
- [ ] Проверить производительность
- [ ] Убедиться что TypeScript доволен
- [ ] Запустить существующие E2E тесты
- [ ] Обновить документацию

---

## 📝 Команды для тестирования

```bash
# Развернуть сервер разработки
npm run dev

# Запустить тесты
npm run test

# Type checking
npm run typecheck

# Линтинг
npm run lint

# Build
npm run build
```

---

## ⏱️ Расчетное время

- Интеграция IssueTableRow: 1 час
- Интеграция useCellEditor: 30 минут
- Тестирование и отладка: 30 минут
- **Итого:** ~2 часа

---

## 🆘 Возможные проблемы

### Проблема 1: Props не совпадают
**Решение:** Проверить интерфейс IssueTableRowProps и убедиться что все пропсы передаются

### Проблема 2: Refs не работают
**Решение:** Убедиться что textareaRefs передается как MutableRefObject

### Проблема 3: Drag & drop не работает
**Решение:** Проверить dragListeners объект передается правильно

### Проблема 4: TypeScript ошибки
**Решение:** Проверить что все типы правильно импортированы из types/index.ts

---

**Ready to integrate! 🚀**
