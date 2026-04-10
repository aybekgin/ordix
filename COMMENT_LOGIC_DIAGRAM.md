# Логика комментариев: Визуальное объяснение

## 1. Структура данных

```
Issue
├── id: string
├── question: string
└── updates: DailyUpdate[]
    ├── id: string
    ├── date: 'today' | 'DD.MM.YYYY'  ← Маркер или реальная дата
    ├── comment: string
    ├── statusType: StatusType
    └── responsibles: User[]
```

### Пример данных
```typescript
{
  id: 'issue-1',
  question: 'Тестируемая задача',
  updates: [
    { id: '1', date: '08.04.2026', comment: 'Вчера...' },      // Старый
    { id: '2', date: 'today',      comment: 'Первый сегодня' }, // 'today'
    { id: '3', date: 'today',      comment: 'Второй сегодня' }  // 'today' (последний)
  ]
}
```

## 2. Отображение в UI

### Колонка "Последний комментарий" (today)
```
┌─────────────────────────────────┐
│  Второй сегодня                 │  ← getUpdateForColumn(..., 'today', ...)
│  (ПОСЛЕДНИЙ элемент с date='today')  │
└─────────────────────────────────┘
```

**Функция:** `getUpdateForColumn(issue, 'today', todayStr)`
```typescript
const todayUpdates = issue.updates.filter((u) => u.date === 'today');
return getLastItem(todayUpdates);  // Берем последний = [3]
```

### Колонка "Предыдущие комментарии" (last)
```
┌─────────────────────────────────┐
│  Первый сегодня                 │  ← getPreviousComment(...)
│  (ВТОРОЙ с конца)               │
└─────────────────────────────────┘
```

**Функция:** `getPreviousComment(issue, todayStr)`
```typescript
// Есть 2+ 'today' комментариев?
if (todayComments.length >= 2) {
  return getSecondLastItem(todayComments);  // Берем второй = [2]
}
// Есть старые комментарии?
if (oldComments.length > 0) {
  return getLastItem(oldComments);  // Берем последний старый
}
```

## 3. При нажатии "Добавить комментарий для сегодня"

### До нажатия:
```
updates: [
  [0] { date: '08.04.2026', comment: 'Вчера...' }
  [1] { date: 'today', comment: 'Первый' }
  [2] { date: 'today', comment: 'Второй' } ← ПОСЛЕДНИЙ (в UI)
]

КОЛОНКА "ПОСЛЕДНИЙ" → [2] "Второй"
КОЛОНКА "ПРЕДЫДУЩИЕ" → [1] "Первый"
```

### После нажатия (handleAppendCommentForToday):
```
updates: [
  [0] { date: '08.04.2026', comment: 'Вчера...' }
  [1] { date: 'today', comment: 'Первый' }
  [2] { date: 'today', comment: 'Второй' }
  [3] { date: 'today', comment: '' } ← НОВЫЙ (пустой, с фокусом)
]

КОЛОНКА "ПОСЛЕДНИЙ" → [3] "" (пустой, с курсором)
КОЛОНКА "ПРЕДЫДУЩИЕ" → [2] "Второй"
```

**Ключевой момент:** Старый комментарий [2] остается с `date: 'today'`, но функция `getPreviousComment` теперь видит 3 'today' комментария, поэтому показывает второй с конца [2].

## 4. Логика выбора в getPreviousComment

```
todayComments = [
  { id: '1', comment: 'Первый' },
  { id: '2', comment: 'Второй' },
  { id: '3', comment: '' } ← новый пустой
]
length = 3

Проверка 1: todayComments.length >= 2? YES (3 >= 2)
└─> return getSecondLastItem(todayComments)
    └─> todayComments[3 - 2] = todayComments[1]
        └─> { id: '2', comment: 'Второй' } ✓
```

## 5. Функции-помощники (dateHelpers.ts)

```
getLastItem([a, b, c])          → c
getSecondLastItem([a, b, c])    → b

getComparableDate('today', '09.04.2026')     → Date(09.04.2026)
getComparableDate('08.04.2026', '09.04.2026') → Date(08.04.2026)

isTodayDate('today', '09.04.2026')          → true
isTodayDate('08.04.2026', '09.04.2026')     → false
```

## 6. Поток при редактировании "Предыдущих комментариев"

```
1. Пользователь кликает на "Предыдущие комментарии"
   ↓
2. columnDate = 'last'
   ↓
3. getCellText(issue, 'last', todayStr, ...)
   ├─> update = getPreviousComment(issue, todayStr)
   ├─> return update?.comment
   ↓
4. Если есть текст → показываем его
   ↓
5. При blur → сохраняем с ID этого комментария
```

## 7. Когда нет комментариев за сегодня

```
updates: [
  [0] { date: '08.04.2026', comment: 'Вчера...' }
  [1] { date: '07.04.2026', comment: 'Позавчера' }
]

getPreviousComment():
├─> todayComments.length = 0
├─> oldComments.length = 2
└─> return getLastItem(oldComments) = { date: '08.04.2026', ... }

КОЛОНКА "ПОСЛЕДНИЙ" → пусто (нет 'today' комментариев)
КОЛОНКА "ПРЕДЫДУЩИЕ" → [0] "Вчера..."
```

## 8. После сохранения нового комментария на бэкенд

Когда пользователь сохраняет новый пустой комментарий:

```
Фронтенд отправляет:
- issue_id: '...'
- comment: 'новый текст'
- date: undefined или '09.04.2026' (без originalDate)

Бэкенд:
- Видит что нет originalDate → это НОВЫЙ комментарий
- Создает новую запись в БД с текущим временем created_at
- Возвращает сохраненный комментарий с ID из БД

Фронтенд обновляет state:
- Заменяет temp-id на реальный ID от БД
- Сохраняет originalDate для будущих редактирований
```

## 9. Ошибки, которые может предотвратить эта логика

❌ **Не делайте так:**
```typescript
// Неправильно: берем всегда последний update
const lastUpdate = issue.updates[issue.updates.length - 1];
// Проблема: если это старый комментарий из другой даты, неправильно отобразим
```

❌ **Не делайте так:**
```typescript
// Неправильно: ищем по дате без учета 'today' маркера
issue.updates.find(u => u.date === '09.04.2026')
// Проблема: если есть 'today', не найдем его, т.к. date = 'today', а не '09.04.2026'
```

✅ **Правильно:**
```typescript
// Используем getPreviousComment - она знает всю логику
const previous = getPreviousComment(issue, todayStr);
```
