const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { calculate } = require("./lib/calculator");
const { validate } = require("./lib/validate");
const { getHistory, saveHistory, clearHistory } = require("./lib/storage");
const { sendHtml, sendJson, parseQuery, readBody } = require("./lib/http-utils");
const student = require("./lib/student");
const PORT = Number(process.env.PORT || 3000);

function escapeHtml(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function page(title, content) {
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(title)} | WatchFlow</title><link rel="stylesheet" href="/style.css"></head><body><header><nav><a class="logo" href="/">Watch<span>Flow</span></a><div class="nav-links"><a href="/">Calculator</a><a href="/history">History</a><a href="/about">About</a></div></nav></header><main><section class="hero"><span class="subtitle">MOVIE &amp; TV WATCHLIST / 07</span><h1>${escapeHtml(title)}</h1></section>${content}</main><footer>${escapeHtml(student.name)} | ${escapeHtml(student.id)}<br>Web Technologies 2 · Assignment 1 · Variant 7</footer></body></html>`;
}

async function renderForm(values = {}, errors = {}) {
    const template = await fs.readFile(path.join(__dirname, "public/index.html"), "utf8");
    const replacements = {
        episodes: escapeHtml(values.episodes),
        episodeLength: escapeHtml(values.episodeLength),
        hoursPerDay: escapeHtml(values.hoursPerDay),
        startDate: escapeHtml(values.startDate),
        errors: Object.keys(errors).length ? `<div class="errors" role="alert"><strong>Check your input</strong><ul>${Object.values(errors).map(error => `<li>${escapeHtml(error)}</li>`).join("")}</ul></div>` : "",
        studentName: escapeHtml(student.name),
        studentId: escapeHtml(student.id)
    };
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => replacements[key] ?? "");
}

function resultCard(input, result) {
    const category = escapeHtml(result.category);
    return `<section class="panel"><span class="subtitle">YOUR WATCH PLAN</span><div class="metrics"><div><span>Total watch time</span><strong>${escapeHtml(result.hours)}h ${escapeHtml(result.minutes)}m</strong></div><div><span>Days needed</span><strong>${escapeHtml(result.days)}</strong></div><div><span>Finish date</span><strong>${escapeHtml(result.finishDate)}</strong></div></div><span class="category ${category.replaceAll(" ", "-")}">${category}</span><dl class="details"><div><dt>Episodes</dt><dd>${escapeHtml(input.episodes)}</dd></div><div><dt>Episode length</dt><dd>${escapeHtml(input.episodeLength)} min</dd></div><div><dt>Daily watch time</dt><dd>${escapeHtml(input.hoursPerDay)} h</dd></div><div><dt>Start date</dt><dd>${escapeHtml(input.startDate)}</dd></div></dl></section>`;
}

const routes = new Map();

routes.set("GET /", async (req, res) => {
    sendHtml(res, 200, await renderForm());
});

routes.set("GET /style.css", async (req, res) => {
    const css = await fs.readFile(path.join(__dirname, "public/style.css"), "utf8");
    res.writeHead(200, { "Content-Type": "text/css; charset=utf-8" });
    res.end(css);
});

routes.set("POST /calculate", async (req, res) => {
    const input = await readBody(req);
    const validation = validate(input);
    if (!validation.ok) return sendHtml(res, 400, await renderForm(input, validation.errors));
    const result = calculate(validation.values);
    await saveHistory(validation.values, result);
    sendHtml(res, 200, page("Calculation result", resultCard(validation.values, result) + '<div class="actions"><a class="button" href="/">Calculate again</a><a class="secondary-button" href="/history">Last 10 calculations</a></div>'));
});

routes.set("GET /api/calculate", async (req, res, url) => {
    const validation = validate(parseQuery(url));
    if (!validation.ok) return sendJson(res, 400, { error: "ValidationError", details: validation.errors });
    const result = calculate(validation.values);
    const record = await saveHistory(validation.values, result);
    sendJson(res, 200, { input: validation.values, result, calculatedAt: record.createdAt });
});

routes.set("GET /api/history", async (req, res, url) => {
    const rawLimit = url.searchParams.get("limit") ?? "20";
    const limit = Number(rawLimit);
    if (!/^\d+$/.test(rawLimit) || limit < 1 || limit > 100) return sendJson(res, 400, { error: "Invalid limit" });
    sendJson(res, 200, await getHistory(limit));
});

routes.set("DELETE /api/history", async (req, res) => {
    await clearHistory();
    res.writeHead(204);
    res.end();
});

routes.set("GET /history", async (req, res) => {
    const history = await getHistory(10);
    const records = history.map(record => `<article>${resultCard(record.input, record.result)}<p class="timestamp">${escapeHtml(record.createdAt)}${record.seed ? " · Sample record" : ""}</p></article>`).join("");
    sendHtml(res, 200, page("Calculation history", `<p class="intro">Your last 10 calculations, newest first.</p><div class="history">${records || '<section class="panel">No calculations yet.</section>'}</div><div class="actions"><a class="button" href="/">Back to calculator</a><a class="secondary-button" href="/api/history.csv">Download CSV</a></div>`));
});

routes.set("GET /about", async (req, res) => {
    sendHtml(res, 200, page("About WatchFlow", `<section class="panel"><dl class="details"><div><dt>Student</dt><dd>${escapeHtml(student.name)}</dd></div><div><dt>Student ID</dt><dd>${escapeHtml(student.id)}</dd></div><div><dt>Variant</dt><dd>7</dd></div><div><dt>Domain</dt><dd>Movie and TV Watchlist</dd></div><div><dt>Course</dt><dd>Web Technologies 2 (Back End)</dd></div></dl><p>WatchFlow calculates a viewing plan using a plain Node.js HTTP server.</p></section><div class="actions"><a class="button" href="/">Home</a></div>`));
});

routes.set("GET /api/history.csv", async (req, res) => {
    const history = await getHistory(Infinity);
    const rows = [["id", "episodes", "episodeLength", "hoursPerDay", "startDate", "totalMinutes", "days", "finishDate", "category", "createdAt"], ...history.map(record => [record.id, record.input.episodes, record.input.episodeLength, record.input.hoursPerDay, record.input.startDate, record.result.totalMinutes, record.result.days, record.result.finishDate, record.result.category, record.createdAt])];
    const csv = rows.map(row => row.map(value => '"' + String(value ?? "").replaceAll('"', '""') + '"').join(",")).join("\r\n");
    res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="history.csv"' });
    res.end(csv);
});

function sendError(res, status, message, pathname) {
    if (pathname.startsWith("/api/")) return sendJson(res, status, { error: message });
    sendHtml(res, status, page(`Error ${status}`, `<section class="panel"><p>${escapeHtml(message)}</p><a class="button" href="/">Return home</a></section>`));
}

const server = http.createServer(async (req, res) => {
    const start = performance.now();
    let pathname = "/";
    res.on("finish", () => {
        console.log(`${new Date().toISOString()} ${req.method} ${req.url} ${res.statusCode} ${(performance.now() - start).toFixed(1)}ms`);
    });
    try {
        const url = new URL(req.url, "http://localhost");
        pathname = url.pathname;
        const handler = routes.get(`${req.method} ${pathname}`);
        if (handler) return await handler(req, res, url);
        const allowed = [...routes.keys()].filter(key => key.split(" ")[1] === pathname).map(key => key.split(" ")[0]);
        if (allowed.length) {
            res.setHeader("Allow", allowed.join(", "));
            return sendError(res, 405, "Method Not Allowed", pathname);
        }
        sendError(res, 404, "Page Not Found", pathname);
    } catch (error) {
        console.error(error.message);
        if (res.headersSent) return res.destroy();
        const status = error.statusCode === 413 ? 413 : 500;
        sendError(res, status, status === 413 ? "Request body too large" : "Internal Server Error", pathname);
    }
});

server.listen(PORT, () => console.log(`WatchFlow is running at http://localhost:${PORT}`));
