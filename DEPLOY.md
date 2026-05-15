# Ordix — Deploy Notes (для DevOps)

Контейнеризация готова. Документ описывает что собирать, как пушить в GitLab Container Registry и какие шаги нужны в CI/CD.

---

## Образы

| Сервис   | Контекст сборки | Dockerfile             | Внутренний порт |
|----------|-----------------|------------------------|-----------------|
| backend  | `./backend`     | `backend/Dockerfile`   | 3001            |
| frontend | `./frontend`    | `frontend/Dockerfile`  | 80 (nginx)      |

Frontend образ = nginx, отдаёт SPA + проксирует `/api/` на сервис `backend:3001`. Бэкенду внешний веб-сервер не нужен.

---

## Локальная сборка / проверка

```bash
# Собрать оба образа через compose
docker compose build

# Поднять полный стек (postgres + keycloak + backend + frontend)
docker compose up -d

# Прогнать миграции (одноразово, после старта postgres)
docker compose run --rm backend node dist/runMigrations.js
```

Frontend доступен на `http://localhost:8081` (порт регулируется `FRONTEND_PORT`).

---

## CI/CD пайплайн (GitLab)

Минимальный набор шагов:

### 1. Build

```bash
docker build -t $CI_REGISTRY_IMAGE/backend:$CI_COMMIT_SHA  ./backend
docker build -t $CI_REGISTRY_IMAGE/frontend:$CI_COMMIT_SHA \
  --build-arg VITE_API_URL=$VITE_API_URL \
  --build-arg VITE_KEYCLOAK_URL=$VITE_KEYCLOAK_URL \
  --build-arg VITE_KEYCLOAK_REALM=$VITE_KEYCLOAK_REALM \
  --build-arg VITE_KEYCLOAK_CLIENT_ID=$VITE_KEYCLOAK_CLIENT_ID \
  ./frontend
```

**Важно про frontend:** Vite запекает `VITE_*` переменные в бандл на этапе билда. То есть на каждое окружение (dev/stage/prod) нужен **отдельный билд frontend образа** с правильными URL. Backend в этом плане проще — env читается в рантайме.

### 2. Push в Registry

```bash
docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
docker push $CI_REGISTRY_IMAGE/backend:$CI_COMMIT_SHA
docker push $CI_REGISTRY_IMAGE/frontend:$CI_COMMIT_SHA
```

### 3. Migrate (обязательно ДО рестарта бэкенда)

Запустить одноразовый контейнер из свежего backend образа против целевой БД:

```bash
docker run --rm \
  -e DB_HOST=$DB_HOST -e DB_PORT=$DB_PORT \
  -e DB_USER=$DB_USER -e DB_PASSWORD=$DB_PASSWORD -e DB_NAME=$DB_NAME \
  $CI_REGISTRY_IMAGE/backend:$CI_COMMIT_SHA \
  node dist/runMigrations.js
```

Миграции в стартапе бэкенда НЕ выполняются — это сделано осознанно, чтобы избежать гонок при rolling deploy и чтобы откатить миграции отдельно от кода.

### 4. Deploy

Зависит от целевой инфры. Варианты:

- **docker compose на сервере:** обновить `.env` (выставить `BACKEND_IMAGE` и `FRONTEND_IMAGE` на полные теги из registry) → `docker compose pull && docker compose up -d`
- **Kubernetes:** k8s манифесты или Helm чарт (не в этом репо)
- **Docker Swarm / Nomad:** аналогично

---

## Переменные окружения для прод-сервера

Backend (рантайм):

| Var                       | Описание                              |
|---------------------------|---------------------------------------|
| `NODE_ENV`                | `production`                          |
| `SERVER_PORT`             | `3001`                                |
| `DB_HOST`                 | хост Postgres                         |
| `DB_PORT`                 | `5432`                                |
| `DB_USER`                 | юзер БД                               |
| `DB_PASSWORD`             | пароль БД (**secret**)                |
| `DB_NAME`                 | имя БД                                |
| `KEYCLOAK_URL`            | внутренний URL Keycloak               |
| `KEYCLOAK_REALM`          | `ordix`                               |
| `KEYCLOAK_CLIENT_ID`      | `ordix-client`                        |
| `KEYCLOAK_CLIENT_SECRET`  | секрет клиента (**secret**)           |
| `KEYCLOAK_ADMIN_USERNAME` | master-realm админ (для admin REST)   |
| `KEYCLOAK_ADMIN_PASSWORD` | пароль master-realm админа (**secret**) |
| `KEYCLOAK_TEMP_PASSWORD`  | дефолтный временный пароль для новых юзеров (**secret**) |

Frontend (билд-тайм, передаются через `--build-arg`):

| Var                        | Описание                              |
|----------------------------|---------------------------------------|
| `VITE_API_URL`             | публичный URL API (или `/api`)        |
| `VITE_KEYCLOAK_URL`        | публичный URL Keycloak (для браузера) |
| `VITE_KEYCLOAK_REALM`      | `ordix`                               |
| `VITE_KEYCLOAK_CLIENT_ID`  | `ordix-web`                           |

---

## Edge / TLS

Внутри контейнера nginx слушает 80 без TLS. Терминация HTTPS — на edge (хостовой nginx, Traefik, cloud LB). Прокидывать `X-Forwarded-Proto` для корректной работы redirect-ов.

---

## Healthchecks

- `GET /api/health` — backend
- `GET /healthz` — frontend (nginx статика)
- `pg_isready` — postgres (встроено)

Compose уже завязан на эти проверки в `depends_on.condition: service_healthy`.

---

## Создание юзеров

Бэкенд создаёт юзеров одновременно в Postgres и в Keycloak (через master admin REST API). Каждому новому юзеру выставляется одинаковый временный пароль `KEYCLOAK_TEMP_PASSWORD` с флагом `temporary: true` и required action `UPDATE_PASSWORD` — Keycloak форсирует смену пароля при первом входе.

Админ передаёт юзеру логин (account) и общий временный пароль (например, в личке). После первого логина юзер задаёт свой пароль.

Soft-delete юзера выставляет `enabled=false` в Keycloak — токены такого юзера перестают выдаваться.

**Для prod рекомендуется** переключить admin REST с master-credentials на dedicated service-account client (`ordix-api` уже заведён в realm-config) с ролью `realm-management.manage-users`. В `keycloakAdminClient.ts` потребуется заменить grant_type=password на client_credentials.

---

## Что НЕ автоматизировано

- Бэкапы Postgres (нужно настроить отдельно — `pg_dump` по cron или managed БД)
- Логирование/метрики (Loki, Prometheus, Sentry — не в скоупе докеризации)
- Секреты — сейчас через переменные окружения; в prod использовать GitLab CI/CD Variables (masked + protected) или vault
- Прогон тестов перед деплоем (тестов в проекте пока нет)
