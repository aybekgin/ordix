# 🚀 Ordix - Руководство по запуску и использованию

## ✅ Система готова к использованию!

Полная система управления правами с JWT аутентификацией и multi-tenancy уже реализована.

---

## 📋 Быстрый старт

### 1. Запуск базы данных

```bash
npm run docker:up
```

### 2. Запуск backend

```bash
cd backend
npm install  # если ещё не установлено
npm run dev
```

**Миграции применятся автоматически!** При первом запуске:
- ✅ Создастся "Default Company"
- ✅ Пользователь `testuser` станет OWNER
- ✅ Все проекты привяжутся к компании
- ✅ Все пользователи добавятся как MEMBER

### 3. Запуск frontend

```bash
cd frontend
npm install  # если ещё не установлено
npm run dev
```

### 4. Открыть приложение

Откройте http://localhost:5173

---

## 🎯 Первый вход

1. **Залогиньтесь** как существующий пользователь (например, testuser)
2. **В header увидите:**
   - 🏢 **CompanySelector** - переключение между компаниями
   - ⚙️ **"Company Settings"** - кнопка (видна только OWNER/ADMIN)
   - 👤 **Profile dropdown** - профиль и выход

3. **На странице проекта** (`/projects/:id`):
   - 👥 **"Members"** - кнопка управления участниками проекта

---

## 👥 Управление компанией

### Как попасть в настройки компании:

**Способ 1:** Нажмите кнопку **"Company Settings"** в header (видна только для OWNER/ADMIN)

**Способ 2:** Перейдите напрямую:
```
http://localhost:5173/companies/{company-id}/settings
```

### Что можно делать (OWNER/ADMIN):

✅ Просматривать всех членов компании
✅ Добавлять новых пользователей (**Add Member**)
✅ Изменять роли через dropdown в таблице
✅ Удалять пользователей (**Remove**)

### Роли компании:

| Роль | Цвет | Описание | Права |
|------|------|----------|-------|
| 🟡 **OWNER** | Gold | Создатель компании | Полный контроль |
| 🔵 **ADMIN** | Blue | Администратор | Управление компанией, проектами, пользователями |
| 🟢 **MEMBER** | Green | Участник | Просмотр всех проектов + создание новых |
| ⚪ **VIEWER** | Default | Наблюдатель | Только просмотр проектов |

---

## 📁 Управление проектом

### Как попасть в настройки проекта:

**Способ 1:** На странице проекта нажмите кнопку **"Members"** в header таблицы

**Способ 2:** Перейдите напрямую:
```
http://localhost:5173/projects/{project-id}/settings
```

### Кто может управлять проектом:

✅ Company OWNER
✅ Company ADMIN
✅ Project OWNER
✅ Project EDITOR

### Что можно делать:

✅ Просматривать всех участников проекта
✅ Добавлять новых участников (**Add Member**)
✅ Изменять права через dropdown
✅ Удалять участников (**Remove**)

### Права проекта:

| Право | Цвет | Описание | Возможности |
|-------|------|----------|-------------|
| 🟡 **OWNER** | Gold | Владелец | Полный контроль над проектом |
| 🔵 **EDITOR** | Blue | Редактор | Редактирование + Создание задач + Комментарии |
| 🟢 **CONTRIBUTOR** | Green | Участник | Создание задач + Комментарии |
| ⚪ **VIEWER** | Default | Наблюдатель | Только просмотр |

**⚠️ Важно:** Company OWNER и ADMIN имеют **полный доступ** ко всем проектам компании автоматически!

---

## 🔐 Как работает система прав

### Модель доступа (Hybrid Model)

```
Company Level
    │
    ├─ OWNER/ADMIN ──────────► Автоматический полный доступ ко всем проектам
    │
    └─ MEMBER/VIEWER ────────► Видят все проекты, но для действий нужен ProjectMember
                                │
                                └─ Project Level
                                    ├─ OWNER
                                    ├─ EDITOR
                                    ├─ CONTRIBUTOR
                                    └─ VIEWER
```

### Примеры сценариев:

#### Сценарий 1: Company OWNER
```
✅ Видит все проекты компании
✅ Может редактировать любой проект
✅ Может добавлять/удалять задачи в любом проекте
✅ Может управлять участниками любого проекта
```

#### Сценарий 2: Company MEMBER + Project EDITOR
```
✅ Видит все проекты компании (VIEW_PROJECTS)
✅ Может редактировать конкретный проект (где есть EDITOR)
✅ Может создавать задачи в этом проекте
✅ В других проектах - только просмотр
```

#### Сценарий 3: Company VIEWER
```
✅ Видит все проекты компании
❌ Не может создавать новые проекты
❌ Не может редактировать (если нет ProjectMember)
```

---

## 🛠️ API Endpoints

### Все endpoints защищены JWT токенами!

### Authentication
```http
POST   /api/auth/register
POST   /api/auth/login           # Возвращает accessToken + refreshToken
POST   /api/auth/refresh         # Обновить access token
POST   /api/auth/logout
POST   /api/auth/change-password
GET    /api/auth/me
```

### Companies
```http
GET    /api/companies            # Мои компании
POST   /api/companies            # Создать компанию
GET    /api/companies/:id
PUT    /api/companies/:id        # Требует ADMIN+
DELETE /api/companies/:id        # Требует OWNER

# Company Members
GET    /api/companies/:id/members
POST   /api/companies/:id/members              # Требует ADMIN+
PUT    /api/companies/:id/members/:userId      # Требует ADMIN+
DELETE /api/companies/:id/members/:userId      # Требует ADMIN+
```

### Project Members
```http
GET    /api/projects/:id/members
POST   /api/projects/:id/members               # Требует EDITOR+
PUT    /api/projects/:id/members/:userId       # Требует EDITOR+
DELETE /api/projects/:id/members/:userId       # Требует EDITOR+
```

### Projects (Protected)
```http
GET    /api/projects             # Требует authentication
GET    /api/projects/:id         # Требует project access
PUT    /api/projects/:id         # Требует EDIT permission
DELETE /api/projects/:id         # Требует EDIT permission
```

---

## 🔒 Безопасность

### JWT Tokens

**Access Token:**
- ⏱️ Живет 15 минут
- 📍 Хранится в localStorage
- 🔄 Автоматически обновляется при истечении

**Refresh Token:**
- ⏱️ Живет 7 дней
- 💾 Хранится в БД (можно отзывать)
- 📍 Хранится в localStorage
- ✅ При logout удаляется из БД

### Auto Token Refresh

Frontend автоматически обновляет токен при получении 401:
1. Запрос возвращает 401
2. Interceptor ловит ошибку
3. Отправляет refresh token на `/api/auth/refresh`
4. Получает новые токены
5. Повторяет оригинальный запрос

### Защита от XSS

- ✅ Токены в localStorage (не cookies - избегаем CSRF)
- ✅ HTTP-only cookies не используются
- ✅ JWT подписаны секретным ключом

---

## 🐛 Решение проблем

### Проблема: "Authentication failed" при логине

**Причина:** Миграции не применились или старые данные

**Решение:**
```bash
cd backend
# Очистить БД и применить миграции заново
npm run migration:run
```

### Проблема: "Company not found"

**Причина:** Data migration не выполнилась

**Решение:**
1. Проверьте в БД:
```sql
SELECT * FROM companies;
```
2. Если пусто - перезапустите backend (миграция применится автоматически)

### Проблема: "Access denied to project"

**Возможные причины:**

1. **Не являетесь членом компании:**
   ```sql
   SELECT * FROM company_users WHERE user_id = 'your-user-id';
   ```

2. **Проект не привязан к компании:**
   ```sql
   SELECT * FROM projects WHERE id = 'project-id';
   ```
   Должен быть заполнен `company_id`

3. **Нужны специфичные права:**
   - Company OWNER/ADMIN → имеют доступ ко всем проектам
   - Остальные → нужна запись в `project_members`

### Проблема: Кнопка "Company Settings" не видна

**Причина:** Вы не OWNER и не ADMIN

**Решение:**
1. Проверьте свою роль:
```sql
SELECT * FROM company_users
WHERE user_id = 'your-user-id' AND company_id = 'current-company-id';
```

2. Попросите OWNER/ADMIN повысить вашу роль до ADMIN

### Проблема: Token истек и не обновляется

**Причина:** Refresh token удален из БД или истек

**Решение:**
1. Logout и login заново
2. Очистите localStorage:
```javascript
localStorage.clear();
```

---

## 📊 Структура БД

### Основные таблицы:

```
users                  - Пользователи
companies              - Компании (с soft delete)
company_users          - Связь User ↔ Company (с ролями)
projects               - Проекты (добавлен company_id)
project_members        - Связь User ↔ Project (с правами)
issues                 - Задачи
issue_projects         - Связь Issue ↔ Project (many-to-many)
refresh_tokens         - JWT refresh tokens (для отзыва)
```

### Связи:

```
Company 1──M CompanyUser M──1 User
   │
   └──1──M Project 1──M ProjectMember M──1 User
           │
           └──M──M IssueProject M──1 Issue
```

---

## 🎓 Best Practices

### 1. Создание новой компании

```typescript
// POST /api/companies
{
  "name": "My Company",
  "slug": "my-company"  // уникальный slug
}
```

Автоматически:
- Вы становитесь OWNER
- Можете добавлять пользователей

### 2. Добавление пользователя в компанию

```typescript
// POST /api/companies/:id/members
{
  "userId": "user-uuid",
  "role": "MEMBER"  // или ADMIN, VIEWER
}
```

### 3. Создание проекта

```typescript
// POST /api/projects
{
  "name": "Project Name",
  "company_id": "company-uuid",  // ОБЯЗАТЕЛЬНО!
  "manager_id": "user-uuid",
  "code": "PROJ"  // опционально
}
```

Автоматически:
- Manager становится Project OWNER

### 4. Добавление участника в проект

```typescript
// POST /api/projects/:id/members
{
  "userId": "user-uuid",
  "permission": "EDITOR"  // или CONTRIBUTOR, VIEWER
}
```

---

## 🚀 Следующие шаги

### Рекомендуемые улучшения:

1. **Audit Log**
   - Отслеживание кто, что, когда изменил
   - История изменений прав

2. **Email Приглашения**
   - Приглашение новых пользователей по email
   - Автоматическая регистрация через invite link

3. **Bulk Actions**
   - Массовое добавление пользователей
   - Массовое изменение ролей

4. **Advanced Permissions**
   - Детальные права на уровне Issue
   - Custom roles с настраиваемыми правами

5. **UI Improvements**
   - Скрывать кнопки Edit/Delete для пользователей без прав
   - Использовать PermissionGate в компонентах задач
   - Индикаторы прав на карточках проектов

---

## 📚 Документация

- **PERMISSIONS_SYSTEM.md** - Архитектура системы прав
- **PERMISSIONS_COMPLETE.md** - Полная документация всех фич
- **SETUP_GUIDE.md** (этот файл) - Руководство по использованию

---

## ✨ Готово!

Система полностью функциональна и готова к использованию! 🎉

**Что уже работает:**
- ✅ JWT аутентификация с auto-refresh
- ✅ Multi-tenancy через компании
- ✅ Детальный контроль доступа на 2 уровнях
- ✅ UI для управления пользователями и правами
- ✅ Все API endpoints защищены
- ✅ Production-ready security

**Созданные кнопки для доступа:**
- ✅ "Company Settings" в header (для OWNER/ADMIN)
- ✅ "Members" в header таблицы проекта

Приятного использования! 🚀
