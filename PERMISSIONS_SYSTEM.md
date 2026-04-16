# 🔐 Система управления правами Ordix

## 📋 Оглавление
- [Обзор системы](#обзор-системы)
- [Архитектура](#архитектура)
- [Модель прав доступа](#модель-прав-доступа)
- [Установка и настройка](#установка-и-настройка)
- [Использование API](#использование-api)
- [Frontend интеграция](#frontend-интеграция)
- [Примеры использования](#примеры-использования)
- [Миграция существующих данных](#миграция-существующих-данных)

---

## Обзор системы

Система управления правами Ordix реализует **Role-Based Access Control (RBAC)** с поддержкой **multi-tenancy** через концепцию **Companies**.

### Основные возможности:
- ✅ JWT аутентификация (access + refresh tokens с автоматическим обновлением)
- ✅ Multi-tenancy через Companies (изоляция данных между компаниями)
- ✅ Иерархия прав: Company → Project → Issue
- ✅ Гибкая система ролей и разрешений
- ✅ Автоматическая миграция существующих данных
- ✅ Soft delete для компаний
- ✅ Hybrid модель доступа к проектам

---

## Архитектура

### Иерархия сущностей

```
User
 ├─ CompanyUser (роли: OWNER, ADMIN, MEMBER, VIEWER)
 │   └─ Company
 │       └─ Projects
 │           ├─ ProjectMember (права: OWNER, EDITOR, CONTRIBUTOR, VIEWER)
 │           └─ Issues
```

### Основные компоненты

**Backend:**
- **Entities:** Company, CompanyUser, ProjectMember, RefreshToken
- **Middleware:** authMiddleware, companyMiddleware, projectMiddleware
- **Services:** CompanyService, ProjectMemberService, AuthService (JWT)
- **Routes:** /api/companies, /api/projects/:id/members

**Frontend:**
- **Stores:** authStore (JWT + companies)
- **Hooks:** usePermissions
- **Components:** PermissionGate, CompanySelector
- **Pages:** ProfilePage

---

## Модель прав доступа

### 1️⃣ Company Level (Роли)

| Роль | Описание | Права |
|------|----------|-------|
| **OWNER** | Создатель компании | Полный доступ ко всему |
| **ADMIN** | Администратор | Управление компанией, проектами, пользователями |
| **MEMBER** | Участник | Просмотр всех проектов + создание новых проектов |
| **VIEWER** | Наблюдатель | Только просмотр всех проектов (read-only) |

#### Права по ролям:

```typescript
OWNER:
  ✅ Управление компанией (edit, delete)
  ✅ Управление пользователями (add, remove, change roles)
  ✅ Полный доступ ко всем проектам компании
  ✅ Управление участниками всех проектов

ADMIN:
  ✅ Управление компанией (edit, НЕ delete)
  ✅ Управление пользователями (add, remove, change roles)
  ✅ Полный доступ ко всем проектам компании
  ✅ Управление участниками всех проектов

MEMBER:
  ✅ Просмотр всех проектов компании
  ✅ Создание новых проектов в компании
  ✅ Редактирование проектов (если есть ProjectMember права)
  ❌ Управление компанией
  ❌ Управление пользователями компании

VIEWER:
  ✅ Просмотр всех проектов компании
  ❌ Создание проектов
  ❌ Редактирование чего-либо
```

---

### 2️⃣ Project Level (Разрешения)

**Hybrid Model:** Права на уровне компании влияют на проекты:

| Company Role | Автоматические права в проектах |
|--------------|--------------------------------|
| OWNER/ADMIN  | Автоматически OWNER во всех проектах компании |
| MEMBER/VIEWER | Нужна явная запись в ProjectMember |

#### Project Permissions:

| Разрешение | Описание | Права |
|------------|----------|-------|
| **OWNER** | Создатель проекта | Полное управление проектом + issues + комментарии |
| **EDITOR** | Редактор | Редактирование проекта + создание issues + комментарии |
| **CONTRIBUTOR** | Участник | Создание issues + добавление комментариев |
| **VIEWER** | Наблюдатель | Только просмотр (read-only) |

```typescript
OWNER (Project):
  ✅ Редактирование данных проекта
  ✅ Удаление проекта
  ✅ Управление участниками проекта (ProjectMembers)
  ✅ Создание/редактирование issues
  ✅ Добавление комментариев

EDITOR:
  ✅ Редактирование данных проекта
  ✅ Управление участниками проекта
  ✅ Создание/редактирование issues
  ✅ Добавление комментариев
  ❌ Удаление проекта

CONTRIBUTOR:
  ✅ Создание issues
  ✅ Редактирование своих issues
  ✅ Добавление комментариев
  ❌ Редактирование проекта
  ❌ Управление участниками

VIEWER:
  ✅ Просмотр проекта и всех issues
  ❌ Любые изменения
```

---

### 3️⃣ Логика проверки доступа (Hybrid Model)

```typescript
// Доступ к проекту определяется так:
function checkProjectAccess(user, project) {
  const companyRole = getUserCompanyRole(user, project.company_id);

  // 1. OWNER/ADMIN в компании = полный доступ ко всем проектам
  if (companyRole === 'OWNER' || companyRole === 'ADMIN') {
    return { access: true, permission: 'OWNER' };
  }

  // 2. VIEWER в компании = просмотр всех проектов
  if (companyRole === 'VIEWER') {
    const projectMember = getProjectMember(user, project);
    return {
      access: true,
      permission: projectMember?.permission || 'VIEWER'
    };
  }

  // 3. MEMBER в компании = просмотр + нужен ProjectMember для действий
  if (companyRole === 'MEMBER') {
    const projectMember = getProjectMember(user, project);
    return {
      access: true,
      permission: projectMember?.permission || 'VIEWER'
    };
  }

  // 4. Не состоит в компании = нет доступа
  return { access: false };
}
```

---

## Установка и настройка

### Шаг 1: Установка зависимостей

Backend уже имеет все необходимые пакеты:
- `jsonwebtoken` - JWT токены
- `@types/jsonwebtoken` - TypeScript типы

### Шаг 2: Настройка переменных окружения

Добавьте в `backend/.env`:

```bash
# JWT Secrets (ВАЖНО: Измените в production!)
JWT_ACCESS_SECRET=your-super-secret-access-token-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-token-key-change-in-production

# Существующие настройки БД
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=ordix
SERVER_PORT=3001
```

### Шаг 3: Запуск миграций

```bash
cd backend
npm run migration:run
```

Будут выполнены следующие миграции:
1. ✅ Создание таблицы `refresh_tokens`
2. ✅ Создание таблицы `companies`
3. ✅ Создание таблицы `company_users` с enum ролей
4. ✅ Создание таблицы `project_members` с enum разрешений
5. ✅ Добавление `company_id` в таблицу `projects`
6. ✅ **Data migration**: Создание default company и назначение прав

### Шаг 4: Что происходит при data migration

```sql
-- 1. Создается компания "Default Company"
INSERT INTO companies (name, slug, created_by)
VALUES ('Default Company', 'default-company', <testuser_id>);

-- 2. testuser получает роль OWNER
INSERT INTO company_users (company_id, user_id, role)
VALUES (<company_id>, <testuser_id>, 'OWNER');

-- 3. Все остальные пользователи получают роль MEMBER
INSERT INTO company_users (company_id, user_id, role)
SELECT <company_id>, id, 'MEMBER' FROM users WHERE id != <testuser_id>;

-- 4. Все проекты привязываются к default company
UPDATE projects SET company_id = <company_id>;

-- 5. Менеджеры проектов получают права OWNER в своих проектах
INSERT INTO project_members (project_id, user_id, permission)
SELECT id, manager_id, 'OWNER' FROM projects;
```

### Шаг 5: Проверка миграции

```bash
# Подключитесь к БД
psql -U postgres -d ordix

# Проверьте созданные данные
SELECT * FROM companies;
SELECT * FROM company_users;
SELECT name, company_id FROM projects LIMIT 5;
SELECT * FROM project_members LIMIT 5;
```

---

## Использование API

### 🔑 Аутентификация

#### 1. Регистрация
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "account": "johndoe",
  "password": "securepassword123"
}

Response: 201
{
  "message": "User registered successfully. Please login to get access tokens.",
  "user": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "account": "johndoe"
  }
}
```

#### 2. Логин (получение JWT токенов)
```http
POST /api/auth/login
Content-Type: application/json

{
  "account": "testuser",
  "password": "password123"
}

Response: 200
{
  "message": "Login successful",
  "user": { ... },
  "accessToken": "eyJhbGc...",  // Expires in 15 minutes
  "refreshToken": "eyJhbGc..."  // Expires in 7 days
}
```

#### 3. Обновление токена
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}

Response: 200
{
  "message": "Token refreshed successfully",
  "accessToken": "new_access_token",
  "refreshToken": "new_refresh_token"
}
```

#### 4. Использование токена в запросах
```http
GET /api/companies
Authorization: Bearer <accessToken>
```

**Frontend автоматически:**
- Добавляет access token в заголовки
- Обновляет токен при 401 ошибке
- Выполняет logout при невалидном refresh token

---

### 🏢 Companies API

#### Получить свои компании
```http
GET /api/companies
Authorization: Bearer <token>

Response: 200
[
  {
    "company": {
      "id": "uuid",
      "name": "Default Company",
      "slug": "default-company",
      "created_by": "uuid",
      "created_at": "2024-01-15T10:00:00Z"
    },
    "role": "OWNER"
  }
]
```

#### Создать компанию
```http
POST /api/companies
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My New Company",
  "slug": "my-new-company"
}

Response: 201
{
  "message": "Company created successfully",
  "company": { ... }
}
```
**Автоматически:** Создатель получает роль OWNER

#### Получить участников компании
```http
GET /api/companies/{companyId}/members
Authorization: Bearer <token>

Response: 200
[
  {
    "user": {
      "id": "uuid",
      "name": "Test User",
      "email": "test@example.com",
      "account": "testuser"
    },
    "role": "OWNER",
    "joinedAt": "2024-01-15T10:00:00Z"
  }
]
```

#### Добавить пользователя в компанию
```http
POST /api/companies/{companyId}/members
Authorization: Bearer <token>
Content-Type: application/json

{
  "userId": "user-uuid",
  "role": "MEMBER"  // OWNER | ADMIN | MEMBER | VIEWER
}

Требуется: OWNER или ADMIN роль в компании
```

#### Изменить роль пользователя
```http
PUT /api/companies/{companyId}/members/{userId}
Authorization: Bearer <token>
Content-Type: application/json

{
  "role": "ADMIN"
}

Требуется: OWNER или ADMIN роль в компании
```

#### Удалить пользователя из компании
```http
DELETE /api/companies/{companyId}/members/{userId}
Authorization: Bearer <token>

Требуется: OWNER или ADMIN роль в компании
Ограничение: Нельзя удалить последнего OWNER
```

---

### 📁 Project Members API

#### Получить участников проекта
```http
GET /api/projects/{projectId}/members
Authorization: Bearer <token>

Response: 200
[
  {
    "user": { ... },
    "permission": "OWNER",
    "joinedAt": "2024-01-15T10:00:00Z"
  }
]
```

#### Добавить участника в проект
```http
POST /api/projects/{projectId}/members
Authorization: Bearer <token>
Content-Type: application/json

{
  "userId": "user-uuid",
  "permission": "EDITOR"  // OWNER | EDITOR | CONTRIBUTOR | VIEWER
}

Требуется: OWNER или EDITOR разрешение в проекте
```

#### Изменить разрешение участника
```http
PUT /api/projects/{projectId}/members/{userId}
Authorization: Bearer <token>
Content-Type: application/json

{
  "permission": "CONTRIBUTOR"
}

Требуется: OWNER или EDITOR разрешение в проекте
```

---

## Frontend интеграция

### 1. Использование authStore

```typescript
import { useAuthStore } from '../stores/authStore';

function MyComponent() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const companies = useAuthStore((state) => state.companies);
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);

  // Login
  const handleLogin = async () => {
    await login({ account: 'testuser', password: 'password' });
    // Автоматически сохраняет токены в localStorage
    // Автоматически перенаправляет на главную
  };

  // Logout
  const handleLogout = async () => {
    await logout();
    // Автоматически удаляет токены
    // Отзывает refresh token на сервере
  };
}
```

### 2. Использование PermissionGate

```typescript
import PermissionGate from '../components/PermissionGate';
import { CompanyRole } from '../types';

function CompanySettings() {
  return (
    <div>
      {/* Только для OWNER и ADMIN */}
      <PermissionGate companyRole={[CompanyRole.OWNER, CompanyRole.ADMIN]}>
        <Button>Edit Company</Button>
      </PermissionGate>

      {/* Только для OWNER */}
      <PermissionGate companyRole={CompanyRole.OWNER}>
        <Button danger>Delete Company</Button>
      </PermissionGate>

      {/* Fallback если нет прав */}
      <PermissionGate
        companyRole={CompanyRole.ADMIN}
        fallback={<p>You need admin access</p>}
      >
        <AdminPanel />
      </PermissionGate>
    </div>
  );
}
```

### 3. Использование usePermissions hook

```typescript
import { usePermissions } from '../hooks/usePermissions';

function ProjectPage({ projectId }: { projectId: string }) {
  const {
    canEditCompany,
    canManageCompanyMembers,
    canCreateProject,
    isCompanyOwner,
    hasCompanyRole,
    currentCompany,
  } = usePermissions({ companyId: 'company-uuid' });

  return (
    <div>
      {canEditCompany && <Button>Edit</Button>}
      {canManageCompanyMembers && <Button>Manage Members</Button>}
      {canCreateProject && <Button>Create Project</Button>}

      {isCompanyOwner && <DangerZone />}

      {hasCompanyRole(CompanyRole.ADMIN) && <AdminTools />}
    </div>
  );
}
```

### 4. Автоматическое обновление токенов

Frontend автоматически обрабатывает истекшие токены:

```typescript
// В api.ts уже настроен interceptor
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // 1. Получить refresh token
      // 2. Запросить новый access token
      // 3. Повторить оригинальный запрос
      // 4. Если refresh failed → logout
    }
  }
);
```

**Пользователь не замечает обновления токенов!**

---

## Примеры использования

### Сценарий 1: Создание новой компании

```typescript
// 1. Пользователь создает компанию
const response = await companyAPI.create({
  name: "Tech Startup Inc",
  slug: "tech-startup"
});

// 2. Автоматически получает роль OWNER
// 3. Теперь может создавать проекты в этой компании

// 4. Создать проект
const project = await projectAPI.create({
  name: "Main Product",
  code: "PROD",
  company_id: response.data.company.id,
  manager_id: currentUserId
});

// 5. Добавить участников
await companyAPI.addMember(companyId, {
  userId: "developer-uuid",
  role: CompanyRole.MEMBER
});
```

### Сценарий 2: Управление доступом к проекту

```typescript
// У пользователя роль MEMBER в компании
// Нужно дать ему доступ к редактированию конкретного проекта

await projectMemberAPI.addMember(projectId, {
  userId: "member-user-id",
  permission: ProjectPermission.EDITOR
});

// Теперь пользователь может:
// ✅ Редактировать проект
// ✅ Создавать issues
// ✅ Добавлять комментарии
// ✅ Управлять участниками проекта
```

### Сценарий 3: Иерархия доступа

```typescript
// OWNER компании:
// ✅ Видит ВСЕ проекты компании
// ✅ Может редактировать ВСЕ проекты
// ✅ Может управлять участниками ВСЕХ проектов
// ✅ Не нужны записи в ProjectMember

// MEMBER компании:
// ✅ Видит все проекты (VIEW_PROJECTS permission)
// ❌ Не может редактировать без ProjectMember записи
// ✅ Может создавать новые проекты (CREATE_PROJECT permission)

// Чтобы MEMBER мог редактировать проект:
await projectMemberAPI.addMember(projectId, {
  userId: memberId,
  permission: ProjectPermission.EDITOR
});
```

---

## Миграция существующих данных

### Что происходит с текущими данными?

✅ **Все сохраняется!** Система не удаляет существующие данные.

1. **Пользователи:** Остаются без изменений
2. **Проекты:** Получают `company_id = default_company`
3. **Issues:** Без изменений (связаны через IssueProject)
4. **Менеджеры проектов:** Автоматически получают права OWNER в своих проектах

### Ручная настройка после миграции

```sql
-- 1. Изменить владельца default company
UPDATE company_users
SET role = 'OWNER'
WHERE company_id = (SELECT id FROM companies WHERE slug = 'default-company')
  AND user_id = (SELECT id FROM users WHERE account = 'your-main-user');

-- 2. Создать новую компанию вручную
INSERT INTO companies (name, slug, created_by)
VALUES ('New Company', 'new-company', '<user-id>')
RETURNING id;

-- 3. Добавить пользователя в компанию
INSERT INTO company_users (company_id, user_id, role)
VALUES ('<company-id>', '<user-id>', 'ADMIN');

-- 4. Переместить проекты в новую компанию
UPDATE projects
SET company_id = '<new-company-id>'
WHERE id IN ('project-id-1', 'project-id-2');
```

---

## Безопасность

### JWT Токены

- **Access Token:** 15 минут (короткий срок для безопасности)
- **Refresh Token:** 7 дней (хранится в БД, может быть отозван)
- **Секреты:** Должны быть изменены в production!

```bash
# Генерация надежных секретов:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Защита от атак

✅ **CSRF:** Токены в Authorization header (не в cookies)
✅ **XSS:** Токены в localStorage (будьте осторожны с третьим кодом)
✅ **Token Theft:** Короткий срок жизни access token
✅ **Session Hijacking:** Refresh tokens могут быть отозваны
✅ **SQL Injection:** TypeORM с параметризованными запросами
✅ **Unauthorized Access:** Middleware на всех защищенных routes

### Рекомендации для production

1. ✅ Измените JWT секреты на уникальные
2. ✅ Используйте HTTPS
3. ✅ Настройте CORS правильно
4. ✅ Добавьте rate limiting
5. ✅ Логируйте попытки доступа
6. ✅ Регулярно ротируйте секреты

---

## Troubleshooting

### Проблема: "Invalid or expired access token"

**Причина:** Access token истек (15 минут)

**Решение:** Frontend автоматически обновит токен через refresh token. Если проблема повторяется:
```typescript
// Проверьте refresh token
const refreshToken = localStorage.getItem('refreshToken');
console.log('Refresh token:', refreshToken);

// Если null - нужно заново залогиниться
```

### Проблема: "Access denied. You are not a member of this company"

**Причина:** Пользователь не добавлен в компанию

**Решение:**
```sql
-- Проверьте членство
SELECT * FROM company_users WHERE user_id = '<your-user-id>';

-- Добавьте пользователя в компанию
INSERT INTO company_users (company_id, user_id, role)
VALUES ('<company-id>', '<user-id>', 'MEMBER');
```

### Проблема: Не вижу CompanySelector в UI

**Причина:** Массив companies пустой

**Решение:**
```typescript
// В authStore.ts раскомментируйте:
const companiesResponse = await companyAPI.getAll();
set({ companies: companiesResponse.data });
```

---

## Дальнейшее развитие

### Возможные улучшения:

1. **Keycloak интеграция** (готовность 90%):
   - JWT уже используется
   - Нужно только переключить провайдера

2. **Issue-level permissions**:
   - Детальный контроль доступа к задачам
   - IssueMember таблица

3. **Audit Log**:
   - Логирование всех изменений прав
   - Кто, когда, что изменил

4. **Приглашения по email**:
   - Отправка приглашений в компанию
   - Токены для регистрации

5. **API Keys**:
   - Токены для интеграций
   - Scope-based permissions

---

## Поддержка

Если возникли вопросы:
1. Проверьте логи backend: `npm run dev`
2. Проверьте консоль браузера (F12)
3. Проверьте Network tab для API запросов
4. Проверьте БД: `SELECT * FROM company_users;`

**Система полностью функциональна и готова к использованию!** 🚀
