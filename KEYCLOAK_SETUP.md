# Keycloak - Быстрый старт

## Текущий статус

✅ **Keycloak настроен и работает!**

- **URL**: http://localhost:8080
- **Realm**: ordix
- **Client ID**: ordix-client
- **Client Secret**: `3ipUPpPXBPkZ0yTaqrgLo8rsflqjrWEo`

### Тестовый пользователь

- **Username**: admin
- **Password**: admin123
- **Email**: admin@ordix.local
- **Roles**: admin, user

## Проблема с Admin Console

⚠️ **Admin Console (веб-интерфейс) имеет проблему с iframe в dev режиме** - появляется ошибка "Timeout when waiting for 3rd party check iframe message".

Это известная проблема Keycloak в development mode с third-party cookies в современных браузерах.

## Решение: Использовать CLI для управления

### 1. Подключиться к Keycloak CLI

```bash
docker exec -it ordix-keycloak /opt/keycloak/bin/kcadm.sh config credentials \
  --server http://localhost:8080 \
  --realm master \
  --user admin \
  --password admin
```

### 2. Полезные команды CLI

**Посмотреть клиентов:**
```bash
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh get clients -r ordix --fields clientId,id
```

**Получить Client Secret:**
```bash
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh get clients/4686fcca-5164-45f4-9b42-379b6c75c10f -r ordix --fields secret,clientId
```

**Посмотреть пользователей:**
```bash
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh get users -r ordix
```

**Создать пользователя:**
```bash
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh create users -r ordix \
  -s username=testuser \
  -s email=test@ordix.local \
  -s enabled=true
```

**Установить пароль пользователю:**
```bash
# Получить ID пользователя
USER_ID=$(docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh get users -r ordix -q username=testuser --fields id --format csv --noquotes)

# Установить пароль
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh set-password -r ordix \
  --username testuser \
  --new-password testpassword123
```

**Добавить роль пользователю:**
```bash
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh add-roles -r ordix \
  --uusername testuser \
  --rolename user
```

## Настройка в .env

Добавьте в ваш `.env` файл:

```env
# Keycloak Configuration
KEYCLOAK_PORT=8080
KEYCLOAK_ADMIN=admin
KEYCLOAK_ADMIN_PASSWORD=admin
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=ordix
KEYCLOAK_CLIENT_ID=ordix-client
KEYCLOAK_CLIENT_SECRET=3ipUPpPXBPkZ0yTaqrgLo8rsflqjrWEo
```

## Проверка работы Keycloak

### Получить токен напрямую через REST API

```bash
curl -X POST 'http://localhost:8080/realms/ordix/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'client_id=ordix-client' \
  -d 'client_secret=3ipUPpPXBPkZ0yTaqrgLo8rsflqjrWEo' \
  -d 'username=admin' \
  -d 'password=admin123' \
  -d 'grant_type=password'
```

Ответ должен содержать `access_token`, `refresh_token`, и другие поля.

### Проверить публичный ключ realm

```bash
curl http://localhost:8080/realms/ordix
```

## Интеграция в приложение

### Backend (Express)

1. Установите зависимости:
```bash
cd backend
npm install jsonwebtoken axios
```

2. Создайте middleware для проверки JWT токенов от Keycloak (см. KEYCLOAK_INTEGRATION.md)

### Frontend (React)

1. Установите зависимости:
```bash
cd frontend
npm install @react-keycloak/web keycloak-js
```

2. Настройте Keycloak Provider (см. KEYCLOAK_INTEGRATION.md)

## Управление пользователями

### Вариант 1: Через CLI (рекомендуется)

Используйте команды выше для создания пользователей.

### Вариант 2: Через REST API

```bash
# Получить admin токен
TOKEN=$(curl -X POST 'http://localhost:8080/realms/master/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'client_id=admin-cli' \
  -d 'username=admin' \
  -d 'password=admin' \
  -d 'grant_type=password' | jq -r .access_token)

# Создать пользователя
curl -X POST 'http://localhost:8080/admin/realms/ordix/users' \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "username": "newuser",
    "email": "newuser@ordix.local",
    "enabled": true,
    "credentials": [{
      "type": "password",
      "value": "password123",
      "temporary": false
    }]
  }'
```

### Вариант 3: Self-registration

Пользователи могут регистрироваться сами через форму Keycloak:
http://localhost:8080/realms/ordix/protocol/openid-connect/registrations?client_id=ordix-client&response_type=code&redirect_uri=http://localhost:5173

## Troubleshooting

### Admin Console не загружается

**Проблема**: Ошибка "Timeout when waiting for 3rd party check iframe message"

**Решение**: Используйте CLI (см. выше) или REST API для управления Keycloak.

### Нужно изменить настройки realm

```bash
# Например, отключить SSL requirement
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh update realms/ordix \
  -s sslRequired=NONE
```

### Посмотреть все настройки realm

```bash
docker exec ordix-keycloak /opt/keycloak/bin/kcadm.sh get realms/ordix > realm-config.json
```

## Полезные ссылки

- **Endpoints**: http://localhost:8080/realms/ordix/.well-known/openid-configuration
- **Public Key**: http://localhost:8080/realms/ordix
- **Keycloak CLI Docs**: https://www.keycloak.org/docs/latest/server_admin/#the-admin-cli

## Следующие шаги

1. ✅ Keycloak запущен и настроен
2. ✅ Client Secret получен
3. ✅ Тестовый пользователь создан
4. ⏭️ Интеграция в backend (см. KEYCLOAK_INTEGRATION.md)
5. ⏭️ Интеграция в frontend (см. KEYCLOAK_INTEGRATION.md)
6. ⏭️ Миграция существующих пользователей (опционально)

## Краткая справка

```bash
# Подключиться к CLI
docker exec -it ordix-keycloak /opt/keycloak/bin/kcadm.sh config credentials --server http://localhost:8080 --realm master --user admin --password admin

# Получить токен для тестирования
curl -X POST 'http://localhost:8080/realms/ordix/protocol/openid-connect/token' \
  -d 'client_id=ordix-client' \
  -d 'client_secret=3ipUPpPXBPkZ0yTaqrgLo8rsflqjrWEo' \
  -d 'username=admin' \
  -d 'password=admin123' \
  -d 'grant_type=password'

# Просмотр логов
docker logs -f ordix-keycloak

# Перезапуск
docker restart ordix-keycloak
```
