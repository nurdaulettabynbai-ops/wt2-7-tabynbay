
# WatchFlow — Movie & TV Watchlist

Web Technologies 2 (Back End) — Assignment 1, Variant 7. Student: Tabynbay Nurdaulet.

WatchFlow calculates the total viewing time, number of viewing days, finish date and viewing category. Successful calculations are saved in a local JSON file.

## Setup

Use Node.js 24 LTS and npm. There are no external dependencies.

1. Open `lib/student.js`, replace `YOUR STUDENT ID` with your actual student ID and save.
2. Run the following commands in the project directory. The seed command updates the sample record with your personal information.

```sh
npm install
node seed.js
npm test
npm start
```

Open http://localhost:3000. On Windows PowerShell, use `npm.cmd` instead of `npm` if script execution is restricted. `npm run dev` starts watch mode.

## Environment variables

| Variable | Default | Meaning |
|---|---|---|
| PORT | 3000 | HTTP server port |

`.env.example` documents the variable. To use a different port, set it in the shell before launching (PowerShell: `$env:PORT=3001`).

## Input and calculations

| Field | Accepted values |
|---|---|
| episodes | Integer 1–10000 |
| episodeLength | Integer 1–600 minutes |
| hoursPerDay | Number 0.5–24 |
| startDate | Valid ISO date, 1900-01-01 to 9400-12-31 |

Total minutes = episodes × episode length. Days = ceiling(total minutes / daily available minutes). The start date counts as day one. Categories: weekend (1–2 days), week (3–7 days), long run (8+ days).

## Endpoints

| Method | Path | Input | Success | Errors |
|---|---|---|---|---|
| GET | / | — | 200 HTML form | 500 |
| GET | /style.css | — | 200 CSS | 500 |
| POST | /calculate | URL-encoded form fields | 200 HTML result | 400, 413, 500 |
| GET | /api/calculate | Four query fields | 200 JSON | 400, 500 |
| GET | /api/history | limit=1–100 (default 20) | 200 JSON array | 400, 500 |
| DELETE | /api/history | — | 204 empty | 500 |
| GET | /history | — | 200 last 10 calculations | 500 |
| GET | /about | — | 200 HTML | — |
| GET | /api/history.csv | — | 200 CSV attachment | 500 |

Unknown routes return 404. Unsupported methods return 405 with an Allow header. The API returns JSON errors. The history is newest first. Successful form and API calculations both append history, as required by A1; the mandated GET calculation endpoint consequently has a side effect.

Example for Postman (GET):

```text
http://localhost:3000/api/calculate?episodes=24&episodeLength=45&hoursPerDay=3&startDate=2026-12-11
```

Expected result: 18 hours, 6 days, finish 2026-12-16, week. To test invalid data, change episodes to 0. To test POST, select Body → x-www-form-urlencoded and enter the same four fields. To test deletion, send DELETE to `/api/history`. Restore the seed after clearing with `node seed.js` while the server is stopped.

## Screenshots — complete before submission

The application was verified with HTTP requests and automated tests. A browser policy in the test environment blocked local page navigation, so no browser or Postman screenshots are included. After adding your real student ID, run the server and add your own screenshots to `docs/`:

1. Form at `/` (`form.png`).
2. Successful calculation (`result.png`).
3. HTML 400 validation response (`validation.png`): use Postman POST `/calculate` with an invalid field, such as episodes=0, and view the HTML response (or submit the form with browser validation disabled).
4. GET `/api/calculate` in Postman (`postman.png`).

Embed the captured files here using Markdown image links, e.g. `![Form](docs/form.png)`.

## Decisions

The calculator is a pure function so it can be tested without a server or file access. The week category is defined as 3–7 days because the variant only specifies the weekend boundary, and the start date is treated as the first viewing day. The input ranges are explicit project choices because the variant does not specify them; UTC avoids local daylight-saving shifts, and the date upper limit keeps the result within four-digit years. A promise queue serializes JSON operations, and a temporary file is renamed to reduce the chance of partial writes. A Map centralizes routing and the CSV endpoint provides the two optional A1 bonus features.

## Submission

Before submitting, review and understand all code, update AI_USAGE.md with your actual contributions, and complete the student ID and screenshots. Use one GitHub repository for the course, develop on branch `a1`, make at least six meaningful commits over several days, merge via a pull request to `main`, and tag the merge commit `a1-final`. Upload the repository URL, tag and ZIP without node_modules to LMS. No GitHub repository, commit history or tag is included in this starter archive.


## Screenshots

### Calculator Form
![Calculator](docs/form.png)

### Calculation Result
![Result](docs/result.png)

### Validation Error
![Error 400](docs/error-400.png)

### Postman API Test
![Postman](docs/postman.png)

