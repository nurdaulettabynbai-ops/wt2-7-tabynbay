# WatchFlow A2 — Как запустить и сдать

## Быстрый запуск отдельной копии

1. Распакуй архив. Открой папку wt2-7-tabynbay (в ней есть package.json) в VS Code.
2. В lib/student.js уже указаны имя и Student ID из твоей прошлой настройки A1. Проверь их.
3. В PowerShell выполни:

```powershell
npm.cmd ci
node seed.js
npm.cmd test
npm.cmd start
```

Открой http://localhost:3000 (сервер должен работать).

## Демонстрация на защите

1. / — главная.
2. /shows — каталог с 10 начальными записями. Выбери статус done, сортировку rating и order descending.
3. Add a show — добавь фильм, проверь сообщение после редиректа. Открой Edit, измени статус или рейтинг. Delete show — подтверди удаление только тестовой записи.
4. Покажи неверные данные через POST /shows в Postman: Body → x-www-form-urlencoded: title=Example movie, type=movie, year=190, genres=Drama, status=plan, rating=8. Ответ 400, форма содержит ошибку года.
5. Создай дубликат Interstellar (movie, 2014) — получишь 409.
6. Для XSS-теста создай запись с названием <script>alert(1)</script> и покажи, что текст выводится без выполнения скрипта. После проверки удали запись.
7. GET http://localhost:3000/api/shows — 200 JSON. GET http://localhost:3000/api/shows?sort=bad — 400. GET http://localhost:3000/api/shows/missing — 404.
8. /calculator — работает старый калькулятор A1. Введи 24, 45, 3 и дату — 18 часов / 6 дней.
9. В другом терминале запусти npm.cmd test.
10. Покажи server.js, app.js, routes, controllers, services, models, middlewares, views.

Короткое объяснение на английском:

WatchFlow is my movie and TV watchlist. In Assignment 2, I migrated the project to Express 5 and EJS. I use MVC with a service layer and JSON repository. Users can create, view, edit, delete, search, filter and sort shows. A shared validator checks user input. The service prevents duplicate shows. My error handler returns HTML or JSON. The original calculator still works.

## Важно: A2 нужно добавить в тот же GitHub-репозиторий

Не создавай новый GitHub-репозиторий. Работа должна продолжаться в старой папке, где находится .git. Сохрани старые Student ID и историю, не копируй поверх них исходные lib/student.js и data/history.json из архива. Сохрани скриншоты A1 из docs/; новые скриншоты находятся в docs/a2/ (сделаны до переноса настоящего Student ID; при необходимости обнови на своём компьютере).

В старом проекте останови сервер. Проверь, нет ли несохранённых изменений, и выполни:

```powershell
git status
git switch main
git pull origin main
git switch -c a2
```

Скопируй файлы и папки A2 поверх старого проекта с указанными исключениями. Удали устаревшие public/index.html и public/style.css (теперь используются EJS и public/css/style.css). Не удаляй .git. Запусти команды установки, тестов и сервера из первого раздела.

## Git: примеры логических групп коммитов

Делай реальные изменения и проверки постепенно. Следующий список — пример того, как разделить работу, а не выдуманная история уже выполненных коммитов.

1. package.json и package-lock.json — Configure Express and EJS
2. data/shows.json, models/, schemas/, lib/errors.js — Add show model and repository
3. services/ — Implement show business rules and list options
4. middlewares/ — Add validation and error middleware
5. controllers/, routes/ — Add CRUD and API routes
6. app.js, server.js, lib/storage.js — Configure application and preserve calculator
7. views/, public/ — Add responsive EJS views
8. tests/ — Add integration and validator tests
9. README.md, AI_USAGE.md, GUIDE_RU.md, docs/, .gitignore — Document and verify A2

После проверок:

```powershell
git status
git push -u origin a2
```

На GitHub создай Pull Request base main ← compare a2. После проверки объедини обычным Merge pull request. Затем:

```powershell
git switch main
git pull origin main
git tag a2-final
git push origin a2-final
git archive --format=zip --output=../WatchFlow_A2_Tabynbay_Nurdaulet_Final.zip a2-final
```

Загрузи в LMS ссылку на существующий GitHub-репозиторий, тег a2-final и финальный ZIP. Не публикуй пароли, секреты и лишние персональные данные.
