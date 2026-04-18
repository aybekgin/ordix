#!/bin/bash

# Keycloak Admin Helper Script
# Упрощает управление Keycloak через CLI

set -e

CONTAINER="ordix-keycloak"
REALM="ordix"
KCADM="/opt/keycloak/bin/kcadm.sh"

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Keycloak Admin Helper ===${NC}\n"

# Функция для выполнения команд kcadm
run_kcadm() {
    docker exec $CONTAINER $KCADM "$@"
}

# Автоматическая авторизация
echo "Авторизация в Keycloak..."
run_kcadm config credentials --server http://localhost:8080 --realm master --user admin --password admin > /dev/null 2>&1
echo -e "${GREEN}✓ Авторизован${NC}\n"

# Меню
echo "Выберите действие:"
echo "1. Показать всех пользователей"
echo "2. Создать нового пользователя"
echo "3. Установить пароль пользователю"
echo "4. Показать всех клиентов"
echo "5. Получить Client Secret"
echo "6. Показать информацию о realm"
echo "0. Выход"
echo ""
read -p "Введите номер: " choice

case $choice in
    1)
        echo -e "\n${BLUE}Пользователи realm '$REALM':${NC}"
        run_kcadm get users -r $REALM --fields username,email,enabled | jq .
        ;;
    2)
        read -p "Введите username: " username
        read -p "Введите email: " email
        read -p "Введите пароль: " password

        echo "Создание пользователя..."
        run_kcadm create users -r $REALM \
            -s username=$username \
            -s email=$email \
            -s enabled=true > /dev/null

        echo "Установка пароля..."
        run_kcadm set-password -r $REALM \
            --username $username \
            --new-password $password > /dev/null

        echo -e "${GREEN}✓ Пользователь $username создан${NC}"
        ;;
    3)
        read -p "Введите username: " username
        read -p "Введите новый пароль: " password

        run_kcadm set-password -r $REALM \
            --username $username \
            --new-password $password > /dev/null

        echo -e "${GREEN}✓ Пароль обновлен${NC}"
        ;;
    4)
        echo -e "\n${BLUE}Клиенты realm '$REALM':${NC}"
        run_kcadm get clients -r $REALM --fields clientId,id | jq .
        ;;
    5)
        echo -e "\n${BLUE}Client Secret для ordix-client:${NC}"
        run_kcadm get clients -r $REALM -q clientId=ordix-client --fields secret | jq -r '.[0].secret'
        ;;
    6)
        echo -e "\n${BLUE}Информация о realm '$REALM':${NC}"
        run_kcadm get realms/$REALM --fields realm,enabled,registrationAllowed,loginWithEmailAllowed | jq .
        ;;
    0)
        echo "Выход"
        exit 0
        ;;
    *)
        echo -e "${RED}Неверный выбор${NC}"
        exit 1
        ;;
esac
