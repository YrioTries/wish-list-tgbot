# Wishly · Запуск через Docker Compose

Java 24 и Maven собирают JAR на компьютере разработчика. Docker упаковывает каждый готовый JAR в отдельный образ с Eclipse Temurin 24 JRE Alpine. Для interaction-api отдельный контейнер не нужен.

## 1. Обновление проекта

В корне располагаются pom.xml, docker-compose.yml и каталог deployment. Каждый модуль собирается из собственной директории. Перед запуском убедитесь, что `mvn -version` показывает Java 24. При переходе со старой версии сохраните локальный .env.

Все шесть Dockerfile получают аргумент JAVA_IMAGE из одного блока x-java-build в Compose. Используется eclipse-temurin:24.0.2_12-jre-alpine-3.22. Вручную из корня можно собрать шлюз командой `docker build --build-arg JAVA_IMAGE=eclipse-temurin:24.0.2_12-jre-alpine-3.22 -t wishly-gateway ./infra/gateway-server`.

- В каждом Java-приложении должен быть spring-boot-starter-actuator.
- Для получения адреса Eureka клиенты используют EUREKA_URL. Config Server должен содержать настройки user-service, wishlist-service и gateway-server.
- Каждый контекст сборки совпадает с директорией модуля. Корневой .dockerignore не влияет на эти контексты. Если внутри модуля есть свой .dockerignore, разрешите копирование target/*.jar.
- deployment/health.sh больше не вызывается. Проверки используют wget из Alpine. При смене базового образа проверьте наличие wget.

## 2. Первый запуск

Нужны JDK 24, Maven, Docker Desktop с Linux containers и Docker Compose v2. Выполняйте команды в PowerShell из корня проекта.

Если .env уже настроен, пропустите создание файла. Иначе создайте его один раз.

```powershell
py -3 deployment/init-env.py
```

Без Python скопируйте .env.example в .env и задайте разные случайные значения для POSTGRES_ADMIN_PASSWORD, USER_DB_PASSWORD, WISHLIST_DB_PASSWORD и WISHLY_BOT_KEY. Не добавляйте .env в Git. Изменение пароля в файле не меняет пароль в существующем томе PostgreSQL.

```powershell
mvn -version
docker compose config --quiet
mvn clean package
docker compose up -d --build --wait --wait-timeout 420
docker compose ps
```

Убедитесь, что Maven использует Java 24 и завершился с BUILD SUCCESS. При ошибке сборки остановитесь до запуска Compose. Docker ожидает по одному исполняемому JAR с именем модуля в каждом target. Первый запуск без Telegram поднимает PostgreSQL и пять Java-приложений.

Для запуска бота заполните TELEGRAM_BOT_TOKEN в .env и остановите другие процессы с тем же токеном.

```powershell
docker compose --profile telegram up -d --build --wait --wait-timeout 420
docker compose logs -f telegram-bot
```

## 3. Сеть и готовность

| Сервис | Порт приложения в контейнере | На компьютере |
|---|---|---|
| main-service-db | 5432 | 127.0.0.1:5432 |
| discovery-server | 8761 | http://127.0.0.1:8761 |
| gateway-server | 8080 | http://127.0.0.1:8080 |
| config-server, user-service, wishlist-service, telegram-bot | Случайный, SERVER_PORT=0 | Не публикуется |

Менять порты хоста можно через POSTGRES_HOST_PORT, EUREKA_HOST_PORT и GATEWAY_HOST_PORT. Внутренние адреса сохраняются.

В каждом Java-контейнере Actuator слушает 127.0.0.1:9090. Compose проверяет /actuator/health/readiness внутри контейнера. Для Config Server дополнительно проверяется наличие записи в Eureka. PostgreSQL проверяет подключение к обеим БД под соответствующими ролями. Контейнеры стартуют по зависимостям. Готовность Actuator не проверяет маршрут через Gateway и доставку сообщений Telegram.

## 4. Проверка и повторная сборка

Для проверки Gateway, пользователей и списков можно запустить дополнительный тест. Он создаёт профиль и приватный список и оставляет их в тестовой БД. Если порт Gateway изменён, укажите его после имени скрипта.

```powershell
py -3 deployment/smoke.py
docker compose logs --tail 100 config-server user-service wishlist-service gateway-server
```

После изменения исходников или ресурсов одного приложения пересоберите JAR и образ. Например, для wishlist-service при уже работающих зависимостях

```powershell
mvn -pl core/wishlist-service -am clean package
docker compose up -d --build --no-deps wishlist-service
```

После изменений interaction-api пересоберите проект целиком и повторите запуск нужного профиля с --build. После изменения конфигурации Config Server пересоберите его и перезапустите клиентов, чтобы они прочитали новые настройки.

## 5. PostgreSQL и остановка

Для разработки из IDEA можно запустить только базу данных.

```powershell
docker compose up -d main-service-db
```

При первой инициализации пустого тома deployment/init.sql создаёт базы user_db и wishlist_db с ролями user_service и wishlist_service. Для нового локального стенда используется WISHLY_DDL=update. После создания таблиц можно переключиться на validate и повторить запуск Compose. Старые данные из main не переносятся.

```powershell
docker compose --profile telegram down
```

Обычная остановка сохраняет том pgdata. Ключ -v удаляет том вместе с данными.

## 6. Если запуск не удался

| Симптом | Что проверить |
|---|---|
| COPY не нашёл JAR | Результат mvn clean package, путь target и .dockerignore модуля |
| Ошибка COPY core/ или deployment/health.sh | В модуле остался старый Dockerfile |
| Сервис unhealthy | Выполните команду ниже, затем проверьте журнал сервиса и наличие Actuator |
| Gateway отвечает 503 | Проверьте регистрацию обоих API в Eureka, фактические порты и настройки маршрутов |
| PostgreSQL не принимает пароль | Проверьте соответствие .env реквизитам существующего тома. init.sql выполняется только при первой инициализации |

```powershell
docker compose exec user-service wget -O - http://127.0.0.1:9090/actuator/health/readiness
docker compose logs --tail 100 user-service
```
