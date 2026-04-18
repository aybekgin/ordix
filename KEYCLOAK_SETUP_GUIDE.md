# Руководство по настройке Keycloak для Ordix

## ✅ Что уже сделано

Вся интеграция Keycloak реализована по эталонной схеме:

### Backend:
- ✅ JWKS валидация токенов (`backend/src/utils/keycloakJwks.ts`, `keycloakTokenVerifier.ts`)
- ✅ Middleware для проверки токенов (`backend/src/middleware/keycloakAuthMiddleware.ts`)
- ✅ Role-based access control (`requireRole`, `requireAnyRole`)
- ✅ Environment variables настроены (`backend/.env`)

### Frontend:
- ✅ Keycloak JS adapter (`frontend/src/auth/`)
- ✅ Автоматическое обновление токенов (`initAuth.ts`)
- ✅ API клиент с Keycloak токенами (`services/api.ts`)
- ✅ Environment variables настроены (`frontend/.env`)
- ✅ Интеграция в `main.jsx`

## 🔧 Что нужно настроить вручную

Поскольку realm уже существует, новые клиенты нужно создать через Admin Console.

### Шаг 1: Откройте Keycloak Admin Console

```
URL: http://localhost:8080/admin
Login: admin
Password: admin
```

### Шаг 2: Создайте client "ordix-web" (для React SPA)

1. В realm "ordix" перейдите в **Clients** → **Create client**

2. **General Settings**:
   - Client ID: `ordix-web`
   - Name: `Ordix Web Application (SPA)`
   - Description: `Public client for React frontend`
   - Нажмите **Next**

3. **Capability config**:
   - Client authentication: **OFF** (это public client!)
   - Authorization: **OFF**
   - Authentication flow:
     - ✅ Standard flow
     - ✅ Direct access grants (опционально, для тестирования)
     - ❌ Implicit flow (устарело)
     - ❌ Service accounts roles
   - Нажмите **Next**

4. **Login settings**:
   - Root URL: `http://localhost:5173`
   - Home URL: `http://localhost:5173`
   - Valid redirect URIs: `http://localhost:5173/*`
   - Valid post logout redirect URIs: `http://localhost:5173/*`
   - Web origins: `http://localhost:5173` или `+` (для всех redirect URIs)
   - Нажмите **Save**

5. **Advanced Settings** (вкладка Advanced):
   - Proof Key for Code Exchange Code Challenge Method: **S256**
   - Нажмите **Save**

### Шаг 3: Создайте client "ordix-api" (для Backend service-to-service)

1. В realm "ordix" перейдите в **Clients** → **Create client**

2. **General Settings**:
   - Client ID: `ordix-api`
   - Name: `Ordix API Service`
   - Description: `Confidential client for backend service-to-service communication`
   - Нажмите **Next**

3. **Capability config**:
   - Client authentication: **ON** (confidential client!)
   - Authorization: **OFF**
   - Authentication flow:
     - ❌ Standard flow
     - ❌ Direct access grants
     - ❌ Implicit flow
     - ✅ Service accounts roles
   - Нажмите **Next**

4. **Login settings**:
   - Оставьте пустым (это service account, не для браузера)
   - Нажмите **Save**

5. **Получите Client Secret**:
   - Перейдите на вкладку **Credentials**
   - Скопируйте **Client Secret**
   - Добавьте в `backend/.env` (НЕ в .env.example!):
     ```env
     KEYCLOAK_SERVICE_CLIENT_ID=ordix-api
     KEYCLOAK_SERVICE_CLIENT_SECRET=<ваш-secret-здесь>
     ```

### Шаг 4: Проверьте настройки realm

1. **Realm Settings** → **Tokens**:
   - Access Token Lifespan: `5 minutes` (по умолчанию)
   - Client Session Idle: `30 minutes`
   - SSO Session Idle: `30 minutes`
   - SSO Session Max: `10 hours`

2. **Realm Settings** → **Login**:
   - ✅ User registration
   - ✅ Forgot password
   - ✅ Remember me

## 🧪 Тестирование интеграции

### 1. Проверьте, что Keycloak работает

```bash
# Проверьте статус
docker ps | grep keycloak

# Откройте Admin Console
open http://localhost:8080/admin
```

### 2. Протестируйте получение токена (CLI)

```bash
# Получить токен для пользователя admin/admin123
curl -X POST "http://localhost:8080/realms/ordix/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=ordix-web" \
  -d "grant_type=password" \
  -d "username=admin" \
  -d "password=admin123" \
  -d "scope=openid profile email"
```

Вы должны получить:
```json
{
  "access_token": "eyJhbG...",
  "expires_in": 300,
  "refresh_expires_in": 1800,
  "refresh_token": "eyJhbG...",
  "token_type": "Bearer",
  "not-before-policy": 0,
  "session_state": "...",
  "scope": "openid profile email"
}
```

### 3. Запустите backend и проверьте валидацию токена

```bash
# В одном терминале - запустите backend
cd backend
npm run dev

# В другом терминале - проверьте защищенный endpoint
# Сначала получите токен (как в п.2)
TOKEN="<ваш-access-token>"

# Проверьте защищенный endpoint
curl -X GET "http://localhost:3001/api/users" \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Запустите frontend

```bash
cd frontend
npm run dev
```

Откройте http://localhost:5173

**Ожидаемое поведение:**
1. Вас автоматически перенаправит на страницу логина Keycloak
2. Войдите как `admin` / `admin123`
3. После успешного входа вернетесь в приложение
4. Все API запросы будут автоматически включать Keycloak токен

## 📝 Использование Keycloak в коде

### Backend - защита endpoints

```typescript
// backend/src/routes/users.ts
import { keycloakAuthMiddleware, requireRole } from '../middleware/keycloakAuthMiddleware';

// Защита всех маршрутов
router.use(keycloakAuthMiddleware);

// Доступ только для админов
router.delete('/:id', requireRole('admin'), async (req, res) => {
  const userId = req.keycloakUser?.sub;
  const roles = req.keycloakUser?.roles;
  // ...
});
```

### Frontend - использование токенов

```typescript
// Токены автоматически добавляются в api.ts
import { userAPI } from './services/api';

// Просто используйте API как обычно
const users = await userAPI.getAll();

// Получить информацию о текущем пользователе
import { getCurrentUser, hasRole } from './auth/apiFetch';

const user = getCurrentUser();
if (hasRole('admin')) {
  // Показать админ-функции
}
```

## 🔄 Миграция существующих пользователей

Если нужно перенести пользователей из текущей БД в Keycloak:

### Вариант 1: Вручную через Admin Console

1. Keycloak Admin Console → Users → Add user
2. Заполните данные
3. Credentials → Set password (temporary: false)

### Вариант 2: Через Admin REST API

```bash
# Получить admin токен
ADMIN_TOKEN=$(curl -X POST "http://localhost:8080/realms/master/protocol/openid-connect/token" \
  -d "client_id=admin-cli" \
  -d "grant_type=password" \
  -d "username=admin" \
  -d "password=admin" \
  | jq -r '.access_token')

# Создать пользователя
curl -X POST "http://localhost:8080/admin/realms/ordix/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "firstName": "Test",
    "lastName": "User",
    "enabled": true,
    "credentials": [{
      "type": "password",
      "value": "password123",
      "temporary": false
    }]
  }'
```

### Вариант 3: Скрипт миграции (можно создать)

Создайте скрипт `backend/src/scripts/migrateUsersToKeycloak.ts` для автоматической миграции.

## ⚠️ Важные замечания

### Безопасность:

1. **НЕ храните CLIENT_SECRET в .env.example** - только в локальном .env
2. **НЕ коммитьте .env файлы** - они в .gitignore
3. **PUBLIC client (ordix-web)** не имеет секрета - это нормально для SPA
4. **CONFIDENTIAL client (ordix-api)** имеет секрет - только для backend

### Production:

1. Измените пароли по умолчанию (admin/admin123)
2. Включите HTTPS для Keycloak
3. Настройте надежные client secrets
4. Включите email verification
5. Настройте brute force protection (уже включена)

## 🐛 Troubleshooting

### Ошибка: "client_not_found"

**Причина:** Клиент `ordix-web` не создан в Keycloak

**Решение:** Создайте клиент по инструкции в Шаге 2

### Ошибка: "Invalid token" в backend

**Причина:** Возможно несоответствие `azp` (authorized party)

**Проверка:**
```bash
# Декодируйте токен на jwt.io
echo $TOKEN | cut -d'.' -f2 | base64 -d | jq .

# Проверьте, что "azp": "ordix-web"
```

**Решение:** Убедитесь, что в `backend/.env`:
```env
KEYCLOAK_EXPECTED_AZP=ordix-web
```

### Frontend перенаправляет на Keycloak, но не возвращается

**Причина:** Неправильные redirect URIs

**Решение:** В Keycloak Admin Console → Clients → ordix-web → Valid redirect URIs должно быть `http://localhost:5173/*`

### Токен не обновляется автоматически

**Причина:** Проблема с refresh token flow

**Проверка:** Откройте DevTools → Console, проверьте логи

**Решение:** Убедитесь, что в `frontend/src/auth/initAuth.ts` работает `setInterval` для обновления токенов

## 📚 Дополнительные ресурсы

- **Keycloak Documentation**: https://www.keycloak.org/documentation
- **Admin REST API**: https://www.keycloak.org/docs-api/latest/rest-api/
- **JS Adapter**: https://www.keycloak.org/docs/latest/securing_apps/#_javascript_adapter

## ✅ Checklist финальной проверки

- [ ] Создан client `ordix-web` (public, PKCE S256)
- [ ] Создан client `ordix-api` (confidential, service account)
- [ ] Client secret для `ordix-api` добавлен в `backend/.env`
- [ ] Backend запускается без ошибок
- [ ] Frontend перенаправляет на Keycloak login
- [ ] После логина возвращается в приложение
- [ ] API запросы работают с Keycloak токенами
- [ ] Токены автоматически обновляются

---

**Готово!** Теперь ваше приложение использует Keycloak для аутентификации по эталонной схеме.
