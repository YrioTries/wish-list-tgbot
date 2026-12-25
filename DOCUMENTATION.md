# Wishly · Руководство разработчика

Версия документации — Identity 01. Базовые версии проекта — Java 21, Spring Boot 3.4.4 и Spring Cloud 2024.0.1. Основной сценарий запуска предполагает, что Java-приложения работают из IDE на одном компьютере. PostgreSQL можно запустить локально или в контейнере.

[Настройка](#setup) · [Маршрутизация](#gateway) · [API](#api) · [Проверки](#tests) · [Диагностика](#errors)

<a id="setup"></a>

## 1. Настройка окружения

### Переход со старой конфигурации

Если старое приложение уже работает с `create-drop` и содержит нужные записи, **сделайте резервную копию до остановки**. Проверьте восстановление на отдельной БД. Изменение YAML на диске не отменяет режим уже запущенного приложения.

При переносе изменений из Identity 01 проверьте пути относительно `infra/config-server/src/main/resources/`.

| Ранее | Должно быть |
|---|---|
| `apllication.yaml` | `application.yaml` |
| `config/infra.gateway-server/application.yaml` | `config/infra/gateway-server/application.yaml` |
| `config/core/wish-service/application.yaml` | Отдельный сервис больше не используется. Желания обслуживает wishlist-service |

Сравните старые настройки с новыми перед удалением устаревших копий. Наложение ZIP само по себе не удаляет файлы. Адреса и пароли не переносите в Git.

### Переменные Java-приложений

| Переменная | Где задавать | Значение |
|---|---|---|
| `DB_URL` | UserApplication, WishlistApplication | По умолчанию `jdbc:postgresql://localhost:5432/main` |
| `DB_USER` | Оба сервиса БД | Существующая роль PostgreSQL, например `dbuser` |
| `DB_PASSWORD` | Оба сервиса БД | Действующий пароль роли, без значения по умолчанию |
| `WISHLY_DDL` | Оба сервиса БД | По умолчанию `validate`. Для первой инициализации пустой тестовой БД допустим `update` |
| `WISHLY_BOT_KEY` | UserApplication, TelegramBotApplication и процесс проверочного скрипта | Один и тот же случайный служебный ключ |
| `TELEGRAM_BOT_TOKEN` | Только TelegramBotApplication | Токен бота от BotFather |

В IntelliJ IDEA откройте **Run → Edit Configurations**. Выберите конфигурацию запуска класса, найдите **Environment variables** и через редактор добавьте пары имя–значение. Если поле скрыто, проверьте **Modify options**. Повторите для каждого нужного приложения. Перезапустите процессы. Не сохраняйте конфигурацию с секретами в общих файлах проекта.

Вариант для Windows PowerShell, если приложения будут запущены из этой же консоли

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/main'
$env:DB_USER = 'dbuser'
$credential = Get-Credential -UserName $env:DB_USER -Message 'Пароль роли PostgreSQL'
$env:DB_PASSWORD = $credential.GetNetworkCredential().Password
```

Уже запущенная IDEA эти значения из терминала не получит. Переменная окружения доступна процессу в открытом виде. Она отделяет секрет от исходников, но не шифрует его. Файл .env сам по себе не подключён к этим Java-приложениям. Не записывайте секреты в логи.

### Создание чистой локальной БД

Если роль и база уже созданы, пропустите этот шаг. Для новой установки в `psql` под администратором выполните команды по очереди. Команда `\password` предложит ввести пароль без включения его в SQL.

```sql
CREATE ROLE dbuser LOGIN;
\password dbuser
CREATE DATABASE main OWNER dbuser;
```

Проверьте подключение из той же среды, где запускается Java.

```bash
psql -h localhost -p 5432 -U dbuser -d main -W -c "select current_database(), current_user;"
```

Переменная `DB_PASSWORD` передаёт пароль приложениям. Её изменение не меняет пароль в PostgreSQL.

### Адрес БД и Docker

| Откуда подключается приложение | JDBC URL |
|---|---|
| Из IDE к локальному PostgreSQL или контейнеру с публикацией 5432 на порт 5432 | `jdbc:postgresql://localhost:5432/main` |
| Из IDE к контейнеру с публикацией 5433 на порт 5432 | `jdbc:postgresql://localhost:5433/main` |
| Из контейнера в одной сети Compose с сервисом main-service-db | `jdbc:postgresql://main-service-db:5432/main` |

Если Java тоже работает в контейнерах, передайте переменные каждому Java-сервису через его секцию `environment`. Пример фрагмента для одного сервиса, без определения образа и сетей

```yaml
environment:
  DB_URL: jdbc:postgresql://main-service-db:5432/main
  DB_USER: ${DB_USER:?Set DB_USER}
  DB_PASSWORD: ${DB_PASSWORD:?Set DB_PASSWORD}
  WISHLY_DDL: ${WISHLY_DDL:-validate}
```

Повторите для второго сервиса. В контейнер user-service также передайте WISHLY_BOT_KEY. Для полного развертывания в Docker отдельно настройте адрес Eureka во всех клиентах. В исходных локальных YAML адрес localhost указывает на сам контейнер. Готового Compose-стека в этом комплекте нет.

### Конфигурация Hibernate

Оба файла `config/core/user-service/application.yaml` и `config/core/wishlist-service/application.yaml` в Config Server содержат одинаковый шаблон.

```yaml
server:
  port: 0
spring:
  datasource:
    url: ${DB_URL:jdbc:postgresql://localhost:5432/main}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: ${WISHLY_DDL:validate}
    show-sql: false
```

При `port: 0` приложение получает свободный порт. Найдите его в логах запуска или Eureka. Spring Boot обычно определяет драйвер по JDBC URL при наличии PostgreSQL JDBC в classpath. Явный `driver-class-name: org.postgresql.Driver` допустим. Поле `spring.jpa.hibernate.dialect` из исходного YAML лучше убрать. Для явного выбора диалекта есть `spring.jpa.database-platform`.

| Режим | Поведение и применение |
|---|---|
| `create-drop` | Пересоздаёт управляемую Hibernate схему при запуске и удаляет её при штатном завершении. Подходит для одноразовых тестов |
| `update` | Пытается привести схему к сущностям. Удобно на пустой локальной БД. Не гарантирует корректный перенос старых данных |
| `validate` | Проверяет соответствие схеме без создания таблиц. При несоответствии приложение не запустится |

Для первого запуска на новой тестовой БД установите `WISHLY_DDL=update` у обоих сервисов. Запустите их по очереди, проверьте таблицы, верните `validate` и перезапустите. Для постоянной БД нужны проверенные миграции, включая уникальность пары provider и external_id.

<a id="gateway"></a>

## 2. Eureka, Config Server и Gateway

Разделяйте загрузку настроек, выбор маршрута и поиск адреса сервиса. В Wishly это три разных действия.

**Загрузка настроек.** В `infra/gateway-server/src/main/resources/application.yaml` находятся параметры, необходимые ещё до получения внешней конфигурации. Фрагмент локального файла

```yaml
spring:
  application:
    name: gateway-server
  config:
    import: "configserver:"
  cloud:
    config:
      discovery:
        enabled: true
        serviceId: config-server
```

Gateway находит через Eureka сервис с именем config-server и запрашивает настройки gateway-server. Дублировать эту настройку в самом удалённом файле для первоначального поиска бессмысленно. Префикс optional отсутствует, поэтому недоступность Config Server может остановить запуск.

**Выбор маршрута.** Config Server читает `infra/config-server/src/main/resources/config/infra/gateway-server/application.yaml`.

```yaml
server:
  port: 8080
spring:
  cloud:
    gateway:
      discovery:
        locator:
          enabled: false
      routes:
        - id: user-service-route
          uri: lb://user-service
          predicates:
            - Path=/users/**
        - id: wishlist-service-route
          uri: lb://wishlist-service
          predicates:
            - Path=/presents/wishlist/**,/presents/wish/**
```

Значение true у locator добавляет маршруты по сервисам из реестра. По умолчанию первый сегмент пути содержит serviceId и перед отправкой удаляется. Регистр ID зависит от реестра и настроек. Через такой маршрут можно было бы направить запрос на служебный путь внутри user-service. При false остаются явно настроенные правила. Фильтр StripPrefix=0 в старой версии удалял ноль сегментов, поэтому его убрали.

**Поиск экземпляра.** При запросе `GET /users/17` Gateway выбирает маршрут user-service-route. Для URI `lb://user-service` балансировщик получает доступный экземпляр через реестр. Контроллер получает путь `/users/17`. Динамические порты разрешены и при выключенном locator.

**Бот.** OpenFeign обращается к сервисам напрямую по их именам. Для метода `POST /internal/identities/telegram` отдельного маршрута на Gateway нет. Сам user-service проверяет заголовок X-Wishly-Bot-Key. Отключение locator не ограничивает прямой доступ к порту приложения и не заменяет авторизацию.

<a id="api"></a>

## 3. HTTP API

Для локальных примеров используйте `http://localhost:8080` после запуска Gateway. Внутренний метод регистрации вызывается на фактическом порту user-service.

| Метод и путь | Назначение |
|---|---|
| POST `/users` | Создать внутреннего пользователя без привязки Telegram |
| GET `/users/{userId}` | Получить профиль по внутреннему ID |
| GET `/users?username=alice` | Поиск по имени Wishly |
| PATCH `/users/{userId}/username` | Изменить уникальное имя Wishly |
| PATCH `/users/{userId}/display-name` | Изменить отображаемое имя |
| POST `/presents/wishlist/{ownerId}` | Создать список |
| GET `/presents/wishlist/{ownerId}` | Получить списки владельца |
| POST `/presents/wish/wishlist/{wishlistId}` | Создать массив желаний в списке |
| POST `/internal/identities/telegram` | Служебный поиск или регистрация по telegramUserId |

### Пример в Postman

Установите `Content-Type: application/json`. Для проверки без Telegram создайте временный профиль через `POST /users` с телом `{"displayName":"Анна"}`. Полученное поле id подставьте вместо ownerId. Никакой связи с ботом у такого профиля автоматически не появится.

Создание списка через `POST /presents/wishlist/{ownerId}`

```json
{"name":"Книги","accessRights":"PRIVATE"}
```

Возьмите id созданного списка и подставьте его вместо wishlistId в `POST /presents/wish/wishlist/{wishlistId}`. Даже одно желание передаётся массивом.

```json
[
  {
    "name": "Книга по Java",
    "reference": "https://example.org/books/java",
    "expectedPrice": 1500,
    "description": "Бумажное издание"
  }
]
```

Ожидаемый результат обоих POST — HTTP 201. В ответе второго запроса проверьте созданное желание. Для имени списка пока используйте 3–100 символов. DTO допускает до 150, а колонка ограничена 100. Проверки владельца и валидацию тела запросов ещё предстоит завершить.

<a id="tests"></a>

## 4. Проверка привязки Telegram

| Значение | Источник и назначение |
|---|---|
| telegramUserId | `getFrom().getId()` определяет отправителя |
| chatId | Чат, куда бот отправляет ответ |
| userId | Ключ `users.id`, который бот передаёт в качестве ownerId |
| wishlistId | Ключ списка `wishlist.wishlist_id` |

При первом обращении сервис ищет пару TELEGRAM и строковое представление telegramUserId. Если привязки нет, сохраняет пользователя и привязку в одной транзакции. При конфликте уникальности проигравшая транзакция откатывается, затем сервис повторно читает привязку. Если привязка не появилась, ошибка передаётся дальше. Повторный вход не перезаписывает имя профиля.

### Что делает check_identity.py

Это дополнительная проверка API из комплекта Identity 01. Скрипт не участвует в сборке и запуске Java-приложений. В комплект документации он не дублируется.

1. Запустите user-service на изолированной тестовой БД. Убедитесь, что порт доступен через 127.0.0.1. Запишите исходное число пользователей запросом `SELECT count(*) FROM users;`.
2. В окружении терминала задайте тот же WISHLY_BOT_KEY, что у user-service. Настройки запуска IDEA не передаются в терминал автоматически. Скрипту не нужны пароль БД и токен Telegram.
3. Из каталога со скриптом выполните `python check_identity.py 51234`, заменив 51234 фактическим портом user-service. В Windows также подходит `py -3 check_identity.py 51234`.
4. Скрипт генерирует случайный Telegram ID, синхронно выпускает восемь потоков с одинаковыми данными и сверяет ID в ответах. После успешной сверки отправляет девятый запрос с displayName равным Renamed. Ожидается прежний ID. Успех обозначается строкой `OK, internal user ID …`.
5. На изолированном стенде число пользователей должно вырасти ровно на один. Проверьте единственную привязку. Подставьте значение из строки Test Telegram ID вместо 123456789.

```sql
SELECT u.id, u.display_name, a.provider, a.external_id
FROM users u
JOIN account_identities a ON a.user_id = u.id
WHERE a.provider = 'TELEGRAM' AND a.external_id = '123456789';
```

Тестовый пользователь остаётся в БД. Каждый новый запуск создаёт другой ID. Скрипт не проверяет таблицы, отсутствие лишних пользователей и сохранение имени. Параллельная отправка также не гарантирует, что в конкретном запуске произошёл конфликт вставки.

### Проверка через бота

Отправьте `/start` дважды в личном чате и один раз нажмите «Создать новый список». Запрос ниже относится только к новым данным. Подставьте реальный ID отправителя вместо 123456789.

```sql
SELECT a.external_id, a.user_id, w.wishlist_id, w.owner_id, w.name, w.access_rights
FROM account_identities a
JOIN wishlist w ON w.owner_id = a.user_id
WHERE a.provider = 'TELEGRAM' AND a.external_id = '123456789';
```

Ожидается новый список «Мой вишлист» с PRIVATE. Старые owner_id могли содержать chatId. Нельзя массово считать их внутренними ID или автоматически приписывать групповой чат одному человеку. Сначала установите происхождение данных.

<a id="errors"></a>

## 5. Диагностика

| Симптом | Что проверить |
|---|---|
| Config Server не появился в Eureka | Имя application.yaml, профиль native, адрес Eureka, порядок запуска |
| Gateway не получил маршруты | Путь config/infra/gateway-server/application.yaml и доступность Config Server. В локальном стенде проверьте его ответ по пути /gateway-server/default |
| Через Gateway приходит 503 | Регистрацию целевого сервиса и адрес его экземпляра в Eureka |
| Ошибка подключения к main-service-db из IDE | Используйте localhost с опубликованным портом контейнера |
| Ошибка аутентификации PostgreSQL | Сверьте роль, пароль и целевую БД через psql |
| Schema-validation сообщает об отсутствующей таблице | Проверьте выбранную БД. На пустом тестовом стенде выполните первичную инициализацию |
| Скрипт завершается с KeyError | В окружении процесса Python отсутствует WISHLY_BOT_KEY |
| Внутренний метод вернул 403 с корректным JSON | Сверьте служебный ключ приложения и вызывающего клиента |
| Maven Wrapper не запускается | Проверьте .mvn/wrapper/maven-wrapper.properties. В присланном комплекте есть скрипты, но нет этого файла. Используйте установленный Maven |

## 6. Границы проверки

В итерации Identity 01 исходники четырёх модулей core компилировались локально с доступными JAR. Прошли 19 тестов user-service, включая имитацию конфликта записи. Полная Maven-сборка, фактическое разрешение маршрутов Gateway, PostgreSQL и Telegram в общей среде ещё требуют проверки.

## Справочные материалы

- [Spring Boot — внешняя конфигурация](https://docs.spring.io/spring-boot/3.4/reference/features/external-config.html)
- [Spring Boot — инициализация БД](https://docs.spring.io/spring-boot/3.4/how-to/data-initialization.html)
- [Spring Cloud Config Client](https://docs.spring.io/spring-cloud-config/reference/client.html)
- [Spring Cloud Gateway — DiscoveryClient Route Definition Locator](https://docs.spring.io/spring-cloud-gateway/reference/spring-cloud-gateway-server-webflux/the-discoveryclient-route-definition-locator.html)
- [Docker Compose — сеть сервисов](https://docs.docker.com/compose/how-tos/networking/)
- [IntelliJ IDEA — параметры запуска](https://www.jetbrains.com/help/idea/program-arguments-and-environment-variables.html)
