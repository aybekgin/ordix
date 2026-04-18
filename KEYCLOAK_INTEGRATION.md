# Интеграция Keycloak в Ordix

Этот документ описывает интеграцию Keycloak для централизованной системы аутентификации и авторизации в проекте Ordix.

## Обзор

Keycloak - это open-source решение для управления идентификацией и доступом (IAM), которое предоставляет:

- **Single Sign-On (SSO)** - единая точка входа для всех приложений
- **Social Login** - вход через Google, GitHub, Facebook и другие
- **Two-Factor Authentication (2FA)** - двухфакторная аутентификация
- **User Federation** - интеграция с LDAP, Active Directory
- **Role-Based Access Control (RBAC)** - управление ролями и правами
- **OAuth2 & OpenID Connect** - стандартные протоколы авторизации

## Архитектура

```
┌─────────────────────────────────────────────────────────────┐
│                      PostgreSQL Container                    │
│  ┌──────────────────────┐  ┌──────────────────────────────┐ │
│  │   ordix_db           │  │   keycloak_db                │ │
│  │ (приложение)         │  │ (Keycloak)                   │ │
│  └──────────────────────┘  └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
          │                            │
          │                            │
    ┌─────▼─────┐              ┌───────▼────────┐
    │  Backend  │◄─────────────┤   Keycloak     │
    │  (Express)│  JWT Tokens  │   Container    │
    └─────▲─────┘              └───────▲────────┘
          │                            │
          │                            │
    ┌─────▼─────────────────────────────▼─────┐
    │          Frontend (React)               │
    │  - Login через Keycloak                 │
    │  - Получает JWT токены                  │
    │  - Отправляет токены в Backend          │
    └─────────────────────────────────────────┘
```

## Структура файлов

```
ordix/
├── docker-compose.yml                          # Конфигурация Docker-сервисов
├── .env.example                                # Пример переменных окружения
├── docker/
│   ├── init-db/
│   │   └── 01-init-keycloak-db.sql            # SQL скрипт для создания БД Keycloak
│   └── keycloak/
│       └── realm-config/
│           └── ordix-realm.json                # Конфигурация realm Keycloak
└── KEYCLOAK_INTEGRATION.md                     # Этот документ
```

## Конфигурация базы данных

### Две базы данных в одном PostgreSQL

Вместо создания отдельного контейнера PostgreSQL для Keycloak, используется одна БД с двумя отдельными базами:

1. **ordix_db** - основная база данных приложения
2. **keycloak_db** - база данных для Keycloak

Это обеспечивает:
- Экономию ресурсов (один PostgreSQL контейнер)
- Логическое разделение данных
- Простоту бэкапов и миграций
- Возможность легко разделить в будущем

Скрипт инициализации: `docker/init-db/01-init-keycloak-db.sql`

## Конфигурация Keycloak

### Realm "ordix"

Автоматически импортируется из файла `docker/keycloak/realm-config/ordix-realm.json`.

**Основные параметры:**
- **Realm Name**: ordix
- **Registration**: Включена
- **Email as Username**: Да
- **Reset Password**: Включен
- **Brute Force Protection**: Включена (защита от перебора паролей)

### Client "ordix-client"

Настроенный OAuth2/OIDC клиент для фронтенда и бэкенда.

**Параметры:**
- **Client ID**: ordix-client
- **Client Protocol**: openid-connect
- **Access Type**: confidential (требует client secret)
- **Standard Flow**: Enabled (Authorization Code Flow)
- **Direct Access Grants**: Enabled (Resource Owner Password Credentials)
- **Valid Redirect URIs**:
  - http://localhost:5173/*
  - http://localhost:3001/*
- **Web Origins**:
  - http://localhost:5173
  - http://localhost:3001

### Роли

Предустановленные роли в realm:
- **user** - обычный пользователь
- **admin** - администратор

### Тестовый пользователь

**Логин**: admin
**Пароль**: admin123
**Email**: admin@ordix.local
**Роли**: admin, user

⚠️ **ВАЖНО**: Измените пароль в production!

## Запуск и использование

### 1. Подготовка окружения

Скопируйте `.env.example` в `.env` и настройте переменные:

```bash
cp .env.example .env
```

Убедитесь, что в `.env` указаны параметры Keycloak:

```env
# Keycloak Configuration
KEYCLOAK_PORT=8080
KEYCLOAK_ADMIN=admin
KEYCLOAK_ADMIN_PASSWORD=admin
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=ordix
KEYCLOAK_CLIENT_ID=ordix-client
KEYCLOAK_CLIENT_SECRET=your-client-secret-here
```

### 2. Запуск сервисов

**Вариант А: Первый запуск (нет данных в БД)**

```bash
# Запустите контейнеры
npm run docker:up

# Проверьте статус
docker ps
```

**Вариант Б: У вас уже есть данные в ordix_db**

```bash
# 1. Создайте backup базы данных
docker exec ordix-postgres pg_dump -U ordix_user ordix_db > ordix_backup_$(date +%Y%m%d).sql

# 2. Остановите и удалите старые контейнеры
npm run docker:down
docker volume rm ordix_postgres_data

# 3. Запустите контейнеры заново (init скрипт создаст keycloak_db)
npm run docker:up

# 4. Дождитесь запуска PostgreSQL (проверьте статус)
docker ps

# 5. Восстановите данные из backup
docker exec -i ordix-postgres psql -U ordix_user -d ordix_db < ordix_backup_*.sql

# 6. Проверьте, что данные восстановлены
docker exec ordix-postgres psql -U ordix_user -d ordix_db -c "SELECT COUNT(*) FROM users;"
```

Вы должны увидеть два контейнера:
- `ordix-postgres` (порт 5432)
- `ordix-keycloak` (порт 8080)

### 3. Проверка Keycloak

**Admin Console**: http://localhost:8080/admin

Войдите с учетными данными:
- Username: `admin`
- Password: `admin` (из переменной KEYCLOAK_ADMIN_PASSWORD)

**Realm "ordix"**: http://localhost:8080/realms/ordix

### 4. Получение Client Secret

После первого запуска Keycloak:

1. Откройте Admin Console: http://localhost:8080/admin
2. Выберите realm "ordix"
3. Перейдите в: Clients → ordix-client
4. Откройте вкладку "Credentials"
5. Скопируйте "Client Secret"
6. Добавьте в `.env`:
   ```env
   KEYCLOAK_CLIENT_SECRET=<скопированный-secret>
   ```

## Интеграция с Backend (Express)

### Установка зависимостей

```bash
cd backend
npm install keycloak-connect express-session
```

### Пример middleware для проверки JWT

```typescript
// backend/src/middleware/keycloakAuth.ts
import jwt from 'jsonwebtoken';
import axios from 'axios';

interface KeycloakJWTPayload {
  sub: string;
  email: string;
  preferred_username: string;
  realm_access: {
    roles: string[];
  };
}

let publicKey: string | null = null;

// Получить публичный ключ из Keycloak
async function getPublicKey() {
  if (publicKey) return publicKey;

  const realmUrl = `${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}`;
  const response = await axios.get(realmUrl);

  publicKey = `-----BEGIN PUBLIC KEY-----\n${response.data.public_key}\n-----END PUBLIC KEY-----`;
  return publicKey;
}

export async function keycloakAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const key = await getPublicKey();

    const decoded = jwt.verify(token, key, {
      algorithms: ['RS256']
    }) as KeycloakJWTPayload;

    // Добавляем информацию о пользователе в request
    req.userId = decoded.sub;
    req.userEmail = decoded.email;
    req.userRoles = decoded.realm_access.roles;

    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    return res.status(401).json({ error: 'Invalid token' });
  }
}
```

### Использование middleware

```typescript
// backend/src/index.ts
import { keycloakAuthMiddleware } from './middleware/keycloakAuth';

// Защищенные маршруты
app.use('/api/users', keycloakAuthMiddleware, userRoutes);
app.use('/api/projects', keycloakAuthMiddleware, projectRoutes);
```

## Интеграция с Frontend (React)

### Установка зависимостей

```bash
cd frontend
npm install @react-keycloak/web keycloak-js
```

### Настройка Keycloak Provider

```typescript
// frontend/src/keycloak.ts
import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL || 'http://localhost:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM || 'ordix',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'ordix-client',
});

export default keycloak;
```

```typescript
// frontend/src/main.tsx
import { ReactKeycloakProvider } from '@react-keycloak/web';
import keycloak from './keycloak';

const keycloakProviderInitConfig = {
  onLoad: 'login-required',
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ReactKeycloakProvider
      authClient={keycloak}
      initOptions={keycloakProviderInitConfig}
    >
      <App />
    </ReactKeycloakProvider>
  </React.StrictMode>
);
```

### Использование в компонентах

```typescript
// frontend/src/components/ProtectedComponent.tsx
import { useKeycloak } from '@react-keycloak/web';

export function ProtectedComponent() {
  const { keycloak, initialized } = useKeycloak();

  if (!initialized) {
    return <div>Loading...</div>;
  }

  if (!keycloak.authenticated) {
    return <div>Not authenticated</div>;
  }

  return (
    <div>
      <h1>Welcome, {keycloak.tokenParsed?.preferred_username}!</h1>
      <button onClick={() => keycloak.logout()}>Logout</button>
    </div>
  );
}
```

### Отправка токена в API запросах

```typescript
// frontend/src/services/api.ts
import axios from 'axios';
import keycloak from '../keycloak';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Добавить токен ко всем запросам
api.interceptors.request.use((config) => {
  if (keycloak.token) {
    config.headers.Authorization = `Bearer ${keycloak.token}`;
  }
  return config;
});

// Обновить токен при ошибке 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        await keycloak.updateToken(30);
        error.config.headers.Authorization = `Bearer ${keycloak.token}`;
        return axios.request(error.config);
      } catch (refreshError) {
        keycloak.login();
      }
    }
    return Promise.reject(error);
  }
);

export default api;
```

## Миграция существующих пользователей

### Опция 1: Ручной импорт через Admin Console

1. Откройте Keycloak Admin Console
2. Перейдите в Users
3. Нажмите "Add user"
4. Заполните данные и создайте временный пароль
5. Установите "Temporary password" = true

### Опция 2: Автоматический импорт через API

```typescript
// backend/src/scripts/migrateUsersToKeycloak.ts
import axios from 'axios';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';

async function getAdminToken() {
  const response = await axios.post(
    `${process.env.KEYCLOAK_URL}/realms/master/protocol/openid-connect/token`,
    new URLSearchParams({
      grant_type: 'password',
      client_id: 'admin-cli',
      username: process.env.KEYCLOAK_ADMIN!,
      password: process.env.KEYCLOAK_ADMIN_PASSWORD!,
    })
  );
  return response.data.access_token;
}

async function migrateUsers() {
  await AppDataSource.initialize();
  const userRepository = AppDataSource.getRepository(User);
  const users = await userRepository.find();

  const token = await getAdminToken();

  for (const user of users) {
    try {
      await axios.post(
        `${process.env.KEYCLOAK_URL}/admin/realms/${process.env.KEYCLOAK_REALM}/users`,
        {
          username: user.account,
          email: user.email,
          firstName: user.name.split(' ')[0],
          lastName: user.name.split(' ')[1] || '',
          enabled: true,
          emailVerified: true,
          credentials: [
            {
              type: 'password',
              value: 'ChangeMe123!', // Временный пароль
              temporary: true,
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      console.log(`Migrated user: ${user.email}`);
    } catch (error) {
      console.error(`Failed to migrate user ${user.email}:`, error);
    }
  }

  await AppDataSource.destroy();
}

migrateUsers();
```

Запуск миграции:
```bash
cd backend
npx ts-node src/scripts/migrateUsersToKeycloak.ts
```

## Постепенная миграция

Вы можете использовать оба метода авторизации параллельно:

```typescript
// backend/src/middleware/authMiddleware.ts
export async function hybridAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }

  // Попробовать как Keycloak JWT
  if (authHeader.startsWith('Bearer ')) {
    try {
      await keycloakAuthMiddleware(req, res, next);
      return;
    } catch (error) {
      // Если не Keycloak токен, попробуем старый метод
    }
  }

  // Старый метод авторизации (собственные JWT токены)
  try {
    await legacyAuthMiddleware(req, res, next);
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}
```

## Полезные команды

```bash
# Просмотр логов Keycloak
docker logs -f ordix-keycloak

# Перезапуск Keycloak
docker restart ordix-keycloak

# Просмотр базы данных Keycloak
docker exec -it ordix-postgres psql -U ordix_user -d keycloak_db

# Остановить все сервисы
npm run docker:down

# Удалить все данные (volumes)
docker volume prune
```

## Troubleshooting

### Проблема: Keycloak не стартует

**Решение**: Проверьте логи:
```bash
docker logs ordix-keycloak
```

Убедитесь, что база данных keycloak_db создана:
```bash
docker exec -it ordix-postgres psql -U ordix_user -c "\l"
```

### Проблема: CORS ошибки

**Решение**: Убедитесь, что в Keycloak Client настроены корректные Web Origins:
- http://localhost:5173
- http://localhost:3001

### Проблема: Токен не проходит валидацию

**Решение**:
1. Проверьте, что используется правильный публичный ключ из realm
2. Убедитесь, что токен не истек (по умолчанию 5 минут)
3. Проверьте алгоритм подписи (должен быть RS256)

### Проблема: Не импортируется realm конфигурация

**Решение**:
1. Проверьте, что файл `ordix-realm.json` существует в правильной директории
2. Убедитесь, что в docker-compose.yml указан флаг `--import-realm`
3. Пересоздайте контейнер:
   ```bash
   docker-compose down
   docker volume rm ordix_postgres_data
   docker-compose up -d
   ```

## Дополнительные возможности

### Social Login (Google, GitHub)

1. Откройте Keycloak Admin Console
2. Перейдите в Identity Providers
3. Выберите провайдера (Google, GitHub, Facebook и т.д.)
4. Настройте Client ID и Secret от провайдера
5. Сохраните

### Two-Factor Authentication (2FA)

1. Откройте Keycloak Admin Console
2. Перейдите в Authentication → Required Actions
3. Включите "Configure OTP"
4. Пользователи смогут настроить 2FA при следующем входе

### Custom Email Templates

Keycloak позволяет настроить шаблоны писем для:
- Подтверждения email
- Восстановления пароля
- Уведомлений

Шаблоны находятся в `/opt/keycloak/themes/`

## Производственное развертывание

Для production окружения:

1. **Используйте HTTPS**
   ```yaml
   KC_HTTPS_CERTIFICATE_FILE: /path/to/cert.pem
   KC_HTTPS_CERTIFICATE_KEY_FILE: /path/to/key.pem
   ```

2. **Отключите dev mode**
   ```yaml
   command: start
   KC_HOSTNAME_STRICT: true
   ```

3. **Настройте сильные пароли**
   - Измените KEYCLOAK_ADMIN_PASSWORD
   - Используйте сложные Client Secrets

4. **Настройте rate limiting**
   - Brute force protection (уже включена)
   - Настройте максимальное количество попыток входа

5. **Регулярные бэкапы**
   ```bash
   # Бэкап базы Keycloak
   docker exec ordix-postgres pg_dump -U ordix_user keycloak_db > keycloak_backup.sql
   ```

## Ссылки

- **Keycloak Documentation**: https://www.keycloak.org/documentation
- **REST API**: https://www.keycloak.org/docs-api/latest/rest-api/
- **React Keycloak**: https://github.com/react-keycloak/react-keycloak
- **OpenID Connect**: https://openid.net/connect/

## Поддержка

При возникновении вопросов или проблем с интеграцией Keycloak:

1. Проверьте логи: `docker logs ordix-keycloak`
2. Откройте issue в репозитории проекта
3. Обратитесь к официальной документации Keycloak
