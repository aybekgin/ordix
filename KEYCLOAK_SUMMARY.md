# ✅ Интеграция Keycloak завершена

## 🎉 Что реализовано

Полная интеграция Keycloak по **эталонной схеме** (рекомендации GPT + best practices):

### 🔐 Архитектура безопасности:

- ✅ **Public client (ordix-web)** для React SPA - без секретов, PKCE S256
- ✅ **Confidential client (ordix-api)** для backend service-to-service
- ✅ **JWKS валидация** токенов на backend (не генерирует свои JWT)
- ✅ **Автоматическое обновление токенов** во frontend
- ✅ **Client Secret НЕ в .env.example** - только в локальном .env

## 📁 Созданные файлы

### Backend:
```
backend/
├── .env                                        # ✅ Environment variables (с Keycloak настройками)
├── .env.example                                # ✅ Пример без секретов
├── src/
│   ├── utils/
│   │   ├── keycloakJwks.ts                    # ✅ JWKS клиент для получения публичных ключей
│   │   └── keycloakTokenVerifier.ts           # ✅ Валидация JWT через JWKS
│   └── middleware/
│       └── keycloakAuthMiddleware.ts          # ✅ Middleware + role-based access control
```

### Frontend:
```
frontend/
├── .env                                        # ✅ Environment variables
├── .env.example                                # ✅ Пример (только публичные параметры)
├── src/
│   ├── auth/
│   │   ├── keycloak.ts                        # ✅ Keycloak instance
│   │   ├── initAuth.ts                        # ✅ Инициализация + авто-обновление токенов
│   │   └── apiFetch.ts                        # ✅ Fetch wrapper с Keycloak токенами
│   ├── main.jsx                               # ✅ Обновлен с bootstrap + initAuth
│   └── services/
│       └── api.ts                             # ✅ Обновлен для Keycloak токенов (+ fallback на legacy)
```

### Docker & Documentation:
```
docker/keycloak/realm-config/
├── ordix-realm.json                           # ✅ Новый realm config (2 клиента)
└── ordix-realm-old.json                       # 📦 Старый config (backup)

KEYCLOAK_SETUP_GUIDE.md                        # ✅ Полное руководство по настройке
KEYCLOAK_INTEGRATION.md                        # ✅ Документация интеграции
KEYCLOAK_SUMMARY.md                            # 📄 Этот файл
```

## 🚀 Следующие шаги (вручную)

### 1. Создайте клиенты в Keycloak Admin Console

Откройте: http://localhost:8080/admin (admin / admin)

**Client 1: ordix-web** (для React SPA)
- Client ID: `ordix-web`
- Client authentication: **OFF** (public client)
- Valid redirect URIs: `http://localhost:5173/*`
- Web origins: `http://localhost:5173` или `+`
- PKCE: **S256**

**Client 2: ordix-api** (для Backend)
- Client ID: `ordix-api`
- Client authentication: **ON** (confidential)
- Service accounts roles: **ON**
- Скопируйте Client Secret → добавьте в `backend/.env`

📖 **Подробные инструкции**: см. `KEYCLOAK_SETUP_GUIDE.md`

### 2. Протестируйте

```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
cd frontend
npm run dev

# Откройте http://localhost:5173
# Вас перенаправит на Keycloak login
# Войдите как admin / admin123
```

## 🏗️ Архитектура потока аутентификации

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser (React SPA)                      │
│                                                                  │
│  1. User visits app → initAuth()                                │
│  2. Redirect to Keycloak login                                  │
│  3. User enters credentials                                     │
│  4. Keycloak returns access_token + refresh_token              │
│  5. Tokens stored in Keycloak instance (memory)                │
│  6. Every API call: Authorization: Bearer <access_token>       │
│  7. Auto-refresh tokens every 10s if < 30s remaining           │
└──────────────────┬──────────────────────────────────────────────┘
                   │
                   │ HTTP Request with Bearer token
                   │
                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Backend (Express API)                       │
│                                                                  │
│  1. keycloakAuthMiddleware intercepts request                   │
│  2. Extract Bearer token from Authorization header             │
│  3. Fetch JWKS public keys from Keycloak (cached)              │
│  4. Verify token signature using JWKS                          │
│  5. Validate: issuer, exp, azp (client ID)                     │
│  6. Attach user info to req.keycloakUser                       │
│  7. Check roles if needed (requireRole middleware)             │
│  8. Continue to route handler                                  │
└──────────────────┬──────────────────────────────────────────────┘
                   │
                   │ Fetch JWKS (cached)
                   │
                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Keycloak Server                           │
│                                                                  │
│  • Issues JWT tokens (RS256 signed)                            │
│  • Provides JWKS endpoint with public keys                     │
│  • Handles login, logout, token refresh                        │
│  • Stores users, roles, permissions                            │
│  • Database: keycloak_db (separate from ordix_db)             │
└─────────────────────────────────────────────────────────────────┘
```

## 🔑 Ключевые отличия от старой системы

| Аспект | Старая система | Новая система (Keycloak) |
|--------|----------------|--------------------------|
| **JWT генерация** | Backend генерирует свои JWT | Keycloak генерирует JWT |
| **JWT валидация** | Backend проверяет свои JWT по секрету | Backend проверяет Keycloak JWT через JWKS |
| **Refresh token** | Хранится в БД (RefreshToken entity) | Keycloak управляет refresh tokens |
| **User storage** | ordix_db (users table) | Keycloak DB + опционально ordix_db |
| **Login page** | Custom React форма | Keycloak login page (можно кастомизировать) |
| **Social login** | Нет | Поддержка Google, GitHub, Facebook, etc. |
| **2FA** | Нет | Встроенная поддержка |
| **SSO** | Нет | Single Sign-On для множества приложений |

## 📊 Гибридный подход (реализован)

API клиент поддерживает **оба** метода авторизации:

```typescript
// frontend/src/services/api.ts
api.interceptors.request.use(async (config) => {
  // Приоритет 1: Keycloak token
  if (keycloak.token) {
    await keycloak.updateToken(30);
    config.headers.Authorization = `Bearer ${keycloak.token}`;
  }
  // Fallback: Legacy auth (localStorage)
  else {
    const accessToken = localStorage.getItem('accessToken');
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
  }
  return config;
});
```

Это позволяет **постепенную миграцию**:
1. Сначала запустить Keycloak и протестировать
2. Потом мигрировать пользователей
3. Постепенно отключать старую систему

## 🛡️ Безопасность

### ✅ Что сделано правильно:

1. **Public client без секрета** - ordix-web (SPA) не имеет client secret
2. **PKCE S256** - защита от interception атак
3. **Confidential client с секретом** - ordix-api для backend operations
4. **Секреты не в .env.example** - только в локальном .env
5. **JWKS валидация** - backend не доверяет токенам вслепую
6. **Проверка azp (authorized party)** - защита от token substitution
7. **Автоматическое обновление токенов** - без сохранения в localStorage

### ⚠️ Production checklist:

- [ ] Измените KEYCLOAK_ADMIN_PASSWORD
- [ ] Измените пароль тестового пользователя (admin / admin123)
- [ ] Включите HTTPS для Keycloak
- [ ] Настройте email verification
- [ ] Ротируйте client secrets
- [ ] Настройте session timeouts
- [ ] Включите audit logging

## 📚 Документация

1. **KEYCLOAK_SETUP_GUIDE.md** - пошаговая настройка клиентов
2. **KEYCLOAK_INTEGRATION.md** - полная документация интеграции + примеры кода
3. **KEYCLOAK_SUMMARY.md** - этот файл (краткая сводка)

## 🧪 Тестирование

### Quick test - получить токен через CLI:

```bash
curl -X POST "http://localhost:8080/realms/ordix/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=ordix-web" \
  -d "grant_type=password" \
  -d "username=admin" \
  -d "password=admin123" \
  -d "scope=openid profile email"
```

### Декодировать токен:

```bash
# Скопируйте access_token из ответа выше
echo "<access_token>" | cut -d'.' -f2 | base64 -d | jq .
```

Вы должны увидеть:
```json
{
  "sub": "...",
  "preferred_username": "admin",
  "email": "admin@ordix.local",
  "azp": "ordix-web",
  "realm_access": {
    "roles": ["admin", "user"]
  }
}
```

## 💡 Использование в коде

### Backend - защита routes:

```typescript
import { keycloakAuthMiddleware, requireRole } from '../middleware/keycloakAuthMiddleware';

// Все маршруты требуют аутентификации
router.use(keycloakAuthMiddleware);

// Только для админов
router.delete('/users/:id', requireRole('admin'), async (req, res) => {
  const userId = req.keycloakUser?.sub;
  const roles = req.keycloakUser?.roles;
  // ...
});
```

### Frontend - использование:

```typescript
import { getCurrentUser, hasRole, logout } from './auth/apiFetch';
import { userAPI } from './services/api';

// Получить текущего пользователя
const user = getCurrentUser();
console.log(user.username, user.roles);

// Проверить роли
if (hasRole('admin')) {
  // Показать админ UI
}

// API вызовы (токен добавляется автоматически)
const users = await userAPI.getAll();

// Logout
await logout();
```

## 🎯 Итог

✅ **Все готово к тестированию!**

Осталось только:
1. Создать 2 клиента в Keycloak Admin Console (5 минут)
2. Запустить backend и frontend
3. Протестировать вход через Keycloak

**Результат:**
- Современная, безопасная аутентификация
- Готовность к масштабированию
- Поддержка SSO, 2FA, Social Login
- Централизованное управление пользователями

---

**Вопросы?** См. `KEYCLOAK_SETUP_GUIDE.md` или проверьте Troubleshooting секцию.
