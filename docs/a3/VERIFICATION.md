# Preparation verification

Tests were executed by ChatGPT against a real temporary PostgreSQL 19 beta instance (local test environment), using Node.js 24.24.0. This is not a screenshot or a claim that the student executed the tests.

- SQL setup executed successfully, including rerun.
- Automated test suite: 34 tests, 34 passed, 0 failed.
- Tests cover real database CRUD, validation, search, pagination, duplicate and referenced-delete conflicts, JOIN output, A2 HTML pages, parameterized injection handling, rollback, aggregate report, A1 calculator/history, and a controlled local HTTP TVMaze fixture.
- Rollback demo: CHECK violation 23514; persisted new shows = 0; persisted new genres = 0.
- Real server start and live list request: HTTP 200, meta.total = 11.
- Separate real TVMaze lookup of Breaking Bad: HTTP 200; premiereYear 2008; episodeCount 62. Network availability and timing may differ at defense.
- SIGTERM: server printed "Database pool closed."
- The Git patch was verified by applying its commits to an unchanged A2 baseline with CRLF preserved (`git am --keep-cr --3way`).
- Postman collection executed using Newman with both local server instances and the real TVMaze endpoint: 22 requests, 45 assertions, 0 failures. First TVMaze call ~4 s; cached call ~3 ms. This is an observed preparation-environment result, not a guaranteed speed on every network.
