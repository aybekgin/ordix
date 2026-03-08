# Иерархия задач (Hierarchical Issues)

## Обзор

Система поддерживает бесконечную вложенность задач (подзадачи, подподзадачи и т.д.) с использованием поля `parent_id`.

## 📊 Структура базы данных

### Миграция
- **Файл**: `backend/src/migrations/1772432600000-AddParentIdToIssues.ts`
- **Добавлено**:
  - Колонка `parent_id` (nullable UUID) в таблице `issues`
  - Индекс на `parent_id` для оптимизации запросов
  - Self-referencing foreign key с `RESTRICT` на удаление

### Entity
```typescript
// backend/src/entities/Issue.ts
@Column({ type: 'uuid', nullable: true })
parent_id!: string | null;

@ManyToOne(() => Issue, (issue) => issue.children, { eager: false })
@JoinColumn({ name: 'parent_id' })
parent!: Issue | null;

@OneToMany(() => Issue, (issue) => issue.parent)
children!: Issue[];
```

## 🔌 API Endpoints

### Создание задачи с родителем
```bash
POST /api/issues
Content-Type: application/json

{
  "project_id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Подзадача: Setup database",
  "due_date": "2026-03-11",
  "parent_id": "550e8400-e29b-41d4-a716-446655440001"
}
```

### Получить задачу со всей иерархией
```bash
GET /api/issues/:id/hierarchy
```

**Response** (рекурсивная структура):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "name": "Issue 1: Implement login",
  "due_date": "2026-03-10",
  "parent_id": null,
  "children": [
    {
      "id": "3307d229-37cf-4486-ab9a-df4f98f91756",
      "name": "Subtask: Setup database",
      "due_date": "2026-03-11",
      "parent_id": "550e8400-e29b-41d4-a716-446655440001",
      "children": []
    }
  ]
}
```

### Получить дочерние задачи
```bash
GET /api/issues/:parentId/children
```

### Получить корневые задачи проекта
```bash
GET /api/issues/project/:projectId/root
```

### Обновить задачу (включая parent_id)
```bash
PUT /api/issues/:id
Content-Type: application/json

{
  "parent_id": "new-parent-id-or-null"
}
```

## 🎨 Frontend компоненты

### IssueHierarchy (основной компонент)
Показывает иерархию задач в виде дерева с возможностью добавления подзадач и удаления.

```tsx
import IssueHierarchy from '@/components/IssueHierarchy';

<IssueHierarchy
  projectId={projectId}
  onIssueSelect={(issueId) => {
    // Пользователь выбрал задачу
    console.log('Selected:', issueId);
  }}
  onIssueCreate={(issue) => {
    // Задача создана
    console.log('Created:', issue);
  }}
  onRefresh={() => {
    // Перезагрузить другие компоненты
  }}
/>
```

**Особенности**:
- ✅ Показывает всю иерархию задач
- ✅ При наведении курсора на задачу появляются кнопки действий:
  - 🟢 `+` - Добавить подзадачу
  - 🔴 `✕` - Удалить задачу
- ✅ Кнопка "Добавить задачу верхнего уровня"
- ✅ Модальное окно для создания задач
- ✅ Автоматическое раскрытие всех уровней при загрузке

### CreateSubtaskModal (дополнительный компонент)
Модальное окно для создания подзадачи.

```tsx
import CreateSubtaskModal from '@/components/CreateSubtaskModal';

const [showModal, setShowModal] = useState(false);

<CreateSubtaskModal
  open={showModal}
  parentIssueId="issue-id"
  parentIssueName="Issue 1: Implement login"
  projectId={projectId}
  onClose={() => setShowModal(false)}
  onSuccess={() => {
    // Перезагрузить данные
    loadIssues();
  }}
/>
```

## 💻 API сервис (Frontend)

```typescript
import { issueAPI } from '@/services/api';

// Создать задачу с parent_id
await issueAPI.create({
  project_id: projectId,
  name: 'Название',
  due_date: '2026-03-11',
  parent_id: 'parent-issue-id' // опционально
});

// Получить корневые задачи проекта
const response = await issueAPI.getRootByProject(projectId);

// Получить дочерние задачи
const children = await issueAPI.getChildren(parentIssueId);

// Получить полную иерархию
const hierarchy = await issueAPI.getWithHierarchy(issueId);

// Обновить задачу (включая parent_id)
await issueAPI.update(issueId, {
  parent_id: 'new-parent-id'
});
```

## 🔄 Backend сервис (IssueService)

```typescript
export class IssueService {
  // Получить дочерние задачи по ID родителя
  async getChildrenIssues(parentId: string): Promise<IssueResponseDTO[]>

  // Получить задачу со всеми потомками (рекурсивно)
  async getIssueWithHierarchy(issueId: string): Promise<any | null>

  // Получить только задачи верхнего уровня проекта
  async getRootIssuesByProject(projectId: string): Promise<IssueResponseDTO[]>

  // Создание и обновление учитывают parent_id
  async createIssue(dto: CreateIssueDTO): Promise<IssueResponseDTO>
  async updateIssue(issueId: string, dto: UpdateIssueDTO): Promise<IssueResponseDTO | null>
}
```

## 📋 DTOs

```typescript
// backend/src/dtos/IssueDTO.ts

export class CreateIssueDTO {
  project_id!: string;
  name!: string;
  due_date!: string;
  assignee_id?: string;
  parent_id?: string; // ← Новое поле
}

export class UpdateIssueDTO {
  name?: string;
  due_date?: string;
  assignee_id?: string;
  parent_id?: string | null; // ← Новое поле (null удаляет связь)
  author_id?: string;
  create_status_update?: boolean;
}

export class IssueResponseDTO {
  id!: string;
  project_id!: string;
  name!: string;
  due_date!: string;
  assignee_id?: string;
  parent_id?: string | null; // ← Новое поле
  created_at!: Date;
  updated_at!: Date;
}
```

## 🧪 Примеры использования

### Пример 1: Создание подзадачи через API
```bash
curl -X POST http://localhost:3001/api/issues \
  -H "Content-Type: application/json" \
  -d '{
    "project_id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Subtask: Setup database",
    "due_date": "2026-03-11",
    "parent_id": "550e8400-e29b-41d4-a716-446655440001"
  }'
```

### Пример 2: Интеграция в React компонент
```tsx
import IssueHierarchy from '@/components/IssueHierarchy';
import { Tabs } from 'antd';

export default function ProjectDetailsPage() {
  const { projectId } = useParams();

  return (
    <Tabs>
      <Tabs.TabPane label="Таблица" key="table">
        {/* Существующая таблица */}
      </Tabs.TabPane>

      <Tabs.TabPane label="Иерархия" key="hierarchy">
        <IssueHierarchy
          projectId={projectId!}
          onIssueSelect={(issueId) => {
            // Показать детали задачи
          }}
          onRefresh={() => {
            // Перезагрузить таблицу
          }}
        />
      </Tabs.TabPane>
    </Tabs>
  );
}
```

### Пример 3: Перемещение задачи в иерархии
```typescript
// Переместить задачу под другого родителя
await issueAPI.update('task-id', {
  parent_id: 'new-parent-id'
});

// Сделать задачу корневой
await issueAPI.update('task-id', {
  parent_id: null
});
```

## ⚠️ Ограничения

1. **Удаление родителя**: Нельзя удалить задачу, если у нее есть дочерние задачи (RESTRICT constraint)
2. **Циклические ссылки**: Backend не проверяет циклические зависимости (A→B→A), поэтому избегайте таких случаев на фронтенде
3. **Максимальная глубина**: Теоретически неограниченная, но практически рекомендуется не глубже 5-7 уровней для удобства пользователя

## 🔐 Безопасность

- Все операции используют те же права доступа, что и обычные задачи
- parent_id проверяется на существование через foreign key
- Удаление защищено RESTRICT constraint

## 📝 Миграция существующих данных

Для существующих задач `parent_id` по умолчанию `NULL` (они становятся корневыми задачами). Никакой специальной миграции данных не требуется.

## 🚀 Будущие улучшения

- [ ] Перетаскивание задач между родителями (drag-and-drop)
- [ ] Проверка циклических зависимостей на бэкенде
- [ ] Фильтрация по глубине иерархии
- [ ] Экспорт иерархии в PDF/Excel
- [ ] Визуализация диаграмм зависимостей
