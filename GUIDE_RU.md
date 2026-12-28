# Assignment 3 — как запустить и защитить

## 1. Установка PostgreSQL (Windows)

Если PostgreSQL ещё нет: https://www.postgresql.org/download/windows/
Установи PostgreSQL Server и pgAdmin 4. Запомни пароль пользователя postgres. Оставь порт 5432.
Открой pgAdmin 4 → Servers → PostgreSQL (введи свой пароль) → Databases → правой кнопкой → Create → Database → название watchflow → Save.

## 2. Запуск в VS Code

Распакуй ZIP. В VS Code: File → Open Folder → выбери папку, где видны package.json, app.js, db и server.js.
Открой Terminal → New Terminal. Выполняй по одной команде:

```powershell
npm.cmd ci
Copy-Item .env.example .env
```

Открой файл .env слева. Вместо YOUR_PASSWORD напиши свой настоящий пароль от PostgreSQL (если в пароле специальные символы, используй URL encoding). Не отправляй этот файл на GitHub.

```powershell
npm.cmd run db:setup
npm.cmd start
```

Появится WatchFlow is running at http://localhost:3000. Не закрывай терминал. В браузере открой http://localhost:3000/shows.

Если ошибка ECONNREFUSED 5432 — запусти PostgreSQL Server. Если password authentication failed — проверь .env и пароль. Если database does not exist — создай watchflow. Если в Postman ECONNREFUSED 3000 — сервер Node.js не запущен.

## 3. Что показать в Postman

В Postman нажми Import, выбери оба JSON файла из папки postman. Справа выбери окружение WatchFlow A3 Local. Отправляй запросы по порядку в коллекции.

Для быстрой защиты:
- GET http://localhost:3000/api/shows — список, data и meta.
- GET http://localhost:3000/api/shows/6586c112-e609-4931-832b-bf80481c8b69 — Interstellar, genres и reviews.
- POST /api/shows — создай запись через запрос 03, статус 201.
- PUT /api/shows/:id — обновление (запрос 06).
- DELETE /api/shows/:id — удаление (запрос 10), 204.
- GET /api/shows/not-a-uuid — 400.
- GET /api/shows/00000000-0000-4000-8000-000000000000 — 404.
- DELETE /api/shows/6586c112-e609-4931-832b-bf80481c8b69 — 409 (есть отзывы).
- GET http://localhost:3000/api/reports/genres — отчёт.
- GET http://localhost:3000/api/external/tvmaze?q=Breaking%20Bad — данные TVMaze. Нажми Send дважды, в Headers ответа покажи X-Cache MISS, затем HIT (если первый уже был в кэше, перезапусти сервер).

Запросы 18–20 требуют доступ к TVMaze. Для запроса 22 отдельно запусти вторую копию сервера в новом терминале:
```powershell
$env:PORT="3001"
$env:TVMAZE_BASE_URL="http://127.0.0.1:1"
npm.cmd start
```
Запрос 22 использует этот порт и должен вернуть 502.

## 4. Тесты и транзакция

В новом терминале (первый сервер можно оставить запущенным):
```powershell
npm.cmd test
npm.cmd run demo:rollback
```
Команда rollback специально пытается записать слишком длинный жанр, получает CHECK violation и выводит нули: новая запись и новый жанр не сохранились.

## 5. GitHub

Используй прежний репозиторий wt2-7-tabynbay. Не создавай новый репозиторий и не заменяй историю.
Для подготовленных коммитов скачай отдельный файл WatchFlow_A3_commits.patch. Сохрани его в Downloads. В VS Code открой именно старый Git-репозиторий (папка wt2-7-tabynbay, не её родитель), где опубликован A2. Выполни:

```powershell
git status
git switch main
git pull origin main
git switch -c a3
git am --keep-cr --3way "$HOME\Downloads\WatchFlow_A3_commits.patch"
```

Перед git switch убедись, что git status показывает чистое рабочее дерево. Если есть личные изменения, сохрани их отдельно или закоммить подходящие изменения; не удаляй их. Если git am сообщает конфликт — остановись, сохрани вывод и попроси помощь; можно отменить незавершённое применение с git am --abort. Не используй force push.

Проверь содержимое файлов и историю (git log --oneline), установи зависимости, настрой свой .env и проверь проект по шагам 2–4. Заполни AI_USAGE.md своими реальными действиями, сохрани и закоммить:
```powershell
git add AI_USAGE.md
git commit -m "Document student verification"
git push -u origin a3
```

Открой https://github.com/nurdaulettabynbai-ops/wt2-7-tabynbay → Compare & pull request → base main, compare a3 → Create pull request → Merge pull request → Confirm merge. Затем:
```powershell
git switch main
git pull origin main
git tag a3-final
git push origin a3-final
git archive --format=zip --output=../WatchFlow_A3_Final.zip a3-final
```

В LMS отправь старую ссылку репозитория, tag a3-final и новый ZIP из родительской папки. В ZIP не должно быть node_modules или .env. Patch предназначен только для применения в Git, не для сдачи вместо проекта.

## 6. Краткая защита (EN / RU)

**EN:** WatchFlow is a movie and TV watchlist. In Assignment 3, PostgreSQL replaces JSON storage for the watchlist. Shows and genres have a many-to-many relationship; shows and reviews have a one-to-many relationship. The API supports CRUD, search, pagination, reviews and a genre report. I use parameterized SQL queries to prevent SQL injection. A transaction saves the show and its genres together; if one statement fails, it rolls back. The server uses TVMaze for external information and caches successful responses for ten minutes.

**RU:** WatchFlow — список фильмов и сериалов. В третьем задании PostgreSQL заменяет JSON-хранилище списка просмотров. Фильмы и жанры связаны «многие ко многим», фильмы и отзывы — «один ко многим». API поддерживает CRUD, поиск, пагинацию, отзывы и отчёт по жанрам. Параметры SQL защищают от SQL-инъекций. Транзакция сохраняет фильм и его жанры вместе, а при ошибке отменяет изменения. Сервер получает внешние данные от TVMaze и кэширует успешные ответы на десять минут.

### Возможные вопросы
- PK — уникальный идентификатор строки. FK — ссылка на PK другой таблицы. UNIQUE запрещает дубликаты.
- M:N — промежуточная таблица show_genres. 1:N — один show может иметь много reviews.
- CASCADE удаляет связанные строки; RESTRICT запрещает удаление; SET NULL сохраняет дочернюю строку без ссылки.
- ACID: Atomicity, Consistency, Isolation, Durability — атомарность, согласованность, изоляция, долговечность.
- LEFT JOIN сохраняет строки слева даже без совпадения; INNER JOIN только совпадающие строки.
- Индекс ускоряет подходящие запросы, но занимает место и увеличивает стоимость изменений.
- 502 — внешний сервер недоступен/вернул некорректный ответ; 504 — превышен таймаут.
- Покажи db/schema.sql, models/shows.repository.js, services/tvmaze.client.js, models/reports.repository.js и Postman.
