const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const request = require("supertest");
const { randomUUID } = require("node:crypto");
const http = require("node:http");
require("dotenv").config({ quiet: true });
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env before running integration tests.");
const schemaName = "wf_test_" + randomUUID().replaceAll("-", "");
const dbUrl = new URL(process.env.TEST_DATABASE_URL || process.env.DATABASE_URL);
dbUrl.searchParams.set("options", "-c search_path=" + schemaName);
process.env.DATABASE_URL = dbUrl.toString();
const pool = require("../db/pool");
const repository = require("../models/shows.repository");

const directory = fs.mkdtempSync(path.join(os.tmpdir(), "watchflow-test-"));
process.env.HISTORY_DATA_FILE = path.join(directory, "history.json");
fs.writeFileSync(process.env.HISTORY_DATA_FILE, "[]");
const app = require("../app");
const { validateFields } = require("../middlewares/validate");
const { showSchema } = require("../schemas/show.schema");
let seed;
let upstream;
let upstreamCalls = 0;
before(async () => {
    await pool.query("CREATE SCHEMA " + schemaName);
    for (const file of ["schema.sql", "seed.sql"]) {
        await pool.query(fs.readFileSync(path.join(__dirname, "../db", file), "utf8"));
    }
    seed = (await pool.query("SELECT id,title FROM shows")).rows;
    upstream = http.createServer((req, res) => {
        upstreamCalls++;
        const url = new URL(req.url, "http://localhost");
        const q = url.searchParams.get("q");
        res.setHeader("Content-Type", "application/json");
        if (q === "slow") return; // socket is aborted by the client timeout
        if (q === "missing") { res.writeHead(404); return res.end("{}"); }
        if (q === "server error") { res.writeHead(503); return res.end("{}"); }
        if (q === "invalid json") return res.end("not JSON");
        if (url.pathname === "/singlesearch/shows") return res.end(JSON.stringify({
            id: 169, name: "Breaking Bad", premiered: "2008-01-20",
            genres: ["Drama", "Crime"], image: { medium: "https://example.test/poster.jpg" },
            language: "English", extra: "discard me"
        }));
        if (url.pathname === "/shows/169/episodes") return res.end(JSON.stringify([{ id: 1 }, { id: 2 }]));
        res.writeHead(404); res.end("{}");
    });
    await new Promise(resolve => upstream.listen(0, "127.0.0.1", resolve));
    process.env.TVMAZE_BASE_URL = "http://127.0.0.1:" + upstream.address().port;
});
const valid = { title: "Test movie", type: "movie", year: "2025", genres: "Drama, Mystery", status: "plan", rating: "8.5" };
after(async () => {
    if (upstream) {
        upstream.closeAllConnections();
        await new Promise(resolve => upstream.close(resolve));
    }
    try { await pool.query("DROP SCHEMA IF EXISTS " + schemaName + " CASCADE"); }
    finally { await pool.end(); fs.rmSync(directory, { recursive: true, force: true }); }
});

test("GET all shows, seeded data and UUID", async () => {
    const res = await request(app).get("/api/shows").expect(200);
    assert.ok(res.body.meta.total >= 10);
    assert.match(res.body.data[0].id, /^[0-9a-f-]{36}$/);
});
test("API searches case-insensitively and filters by status", async () => {
    const res = await request(app).get("/api/shows").query({ q: "INTERSTELLAR", status: "done" }).expect(200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].title, "Interstellar");
});
test("API sorts by year descending", async () => {
    const res = await request(app).get("/api/shows?sort=year&order=desc").expect(200);
    assert.ok(res.body.data.every((x, i, all) => i === 0 || all[i - 1].year >= x.year));
});
test("invalid sort and order return all errors", async () => {
    const res = await request(app).get("/api/shows?sort=bad&order=bad").expect(400);
    assert.ok(res.body.details.sort && res.body.details.order);
});
test("list retains filters and pagination links", async () => {
    const res = await request(app).get("/shows?type=movie&sort=year&order=desc&limit=2").expect(200);
    assert.match(res.text, /value="movie" selected/);
    assert.match(res.text, /Next/);
    assert.match(res.text, /type=movie/);
});
test("API details and missing ID", async () => {
    const res = await request(app).get("/api/shows/" + seed[0].id).expect(200);
    assert.equal(res.body.title, seed[0].title);
    const missing = await request(app).get("/api/shows/" + randomUUID()).expect(404);
    assert.equal(missing.body.error, "NotFound");
    await request(app).get("/api/shows/missing").expect(400);
});
test("new form is not interpreted as ID", async () => {
    await request(app).get("/shows/new").expect(200);
});
test("validator supports optional number and comma-separated genres", () => {
    const result = validateFields(showSchema, { ...valid, rating: "", genres: "Drama, Mystery, Drama" });
    assert.deepEqual(result.errors, {});
    assert.deepEqual(result.values.genres, ["Drama", "Mystery"]);
    assert.equal(result.values.rating, null);
});
test("validator collects all errors and validates date", () => {
    const result = validateFields({ ...showSchema, date: { type: "date", required: true } }, { title: "x", type: "wrong", year: "2.5", genres: ",", status: "wrong", rating: "12", date: "2026-02-30" });
    assert.equal(Object.keys(result.errors).length, 7);
});
test("invalid create form returns 400 and keeps title", async () => {
    const res = await request(app).post("/shows").type("form").send({ ...valid, year: "190" }).expect(400);
    assert.match(res.text, /value="Test movie"/);
    assert.match(res.text, /Minimum: 1888/);
});
test("create, read, update and delete persist via 303 redirects", async () => {
    const created = await request(app).post("/shows").type("form").send(valid).expect(303);
    assert.match(created.headers.location, /^\/shows\/.*\?msg=created$/);
    const id = created.headers.location.split("/")[2].split("?")[0];
    const detail = await request(app).get("/api/shows/" + id).expect(200);
    assert.equal(detail.body.rating, 8.5);
    const updated = await request(app).post("/shows/" + id).type("form").send({ ...valid, status: "done" }).expect(303);
    assert.match(updated.headers.location, /msg=updated/);
    const stored = await pool.query("SELECT status FROM shows WHERE id=$1", [id]);
    assert.equal(stored.rows[0].status, "done");
    await request(app).post("/shows/" + id).type("form").send({ ...valid, status: "" }).expect(400);
    await request(app).post("/shows/" + id + "/delete").expect(303);
    await request(app).get("/api/shows/" + id).expect(404);
});
test("case-insensitive duplicate title, type and year gives 409", async () => {
    const res = await request(app).post("/shows").type("form").send({ ...valid, title: " Interstellar ", year: "2014" }).expect(409);
    assert.match(res.text, /already in your watchlist/);
});
test("user title is HTML-escaped on details and list", async () => {
    const title = "<script>alert(1)</script>";
    const created = await request(app).post("/shows").type("form").send({ ...valid, title }).expect(303);
    const url = created.headers.location;
    const id = url.split("/")[2].split("?")[0];
    const detail = await request(app).get(url).expect(200);
    assert.ok(detail.text.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    assert.ok(!detail.text.includes(title));
    const list = await request(app).get("/shows").query({ q: "alert(1)" }).expect(200);
    assert.ok(list.text.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
    await request(app).post("/shows/" + id + "/delete").expect(303);
});
test("unknown paths return HTML or JSON 404", async () => {
    const html = await request(app).get("/missing").expect(404);
    assert.match(html.text, /Page not found/);
    const json = await request(app).get("/api/missing").expect(404);
    assert.equal(json.body.error, "NotFound");
});
test("A1 calculator API and history remain available", async () => {
    const input = { episodes: 24, episodeLength: 45, hoursPerDay: 3, startDate: "2026-12-18" };
    const res = await request(app).get("/api/calculate").query(input).expect(200);
    assert.equal(res.body.result.days, 6);
    const history = await request(app).get("/api/history").expect(200);
    assert.equal(history.body.length, 1);
    await request(app).get("/api/calculate").query({ ...input, episodes: -1 }).expect(400);
    const form = await request(app).post("/calculator").type("form").send(input).expect(303);
    const result = await request(app).get(form.headers.location).expect(200);
    assert.match(result.text, /18h 0m/);
    await request(app).delete("/api/history").expect(204);
});
test("HTTP body above 10 KiB is rejected", async () => {
    await request(app).post("/shows").type("form").send({ title: "x".repeat(11000) }).expect(413);
});
test("duplicate update is rejected without changing the existing record", async () => {
    const target = seed.find(item => item.title === "Inception");
    await request(app).post("/shows/" + target.id).type("form").send({ ...valid, title: "Interstellar", year: "2014" }).expect(409);
    const unchanged = await request(app).get("/api/shows/" + target.id).expect(200);
    assert.equal(unchanged.body.title, "Inception");
});
test("unsupported legacy HTTP method returns 405 with Allow header", async () => {
    const res = await request(app).post("/about").expect(405);
    assert.equal(res.headers.allow, "GET");
});

test("JSON CRUD, related reviews, Location header, duplicate and restricted delete", async () => {
    const input = { title: "A3 temporary film", type: "movie", year: 2024, genres: ["Drama", "Mystery"], status: "plan", rating: 7 };
    const created = await request(app).post("/api/shows").send(input).expect(201);
    const id = created.body.id;
    assert.equal(created.headers.location, "/api/shows/" + id);
    assert.equal(created.body.genres.length, 2);
    await request(app).post("/api/shows").send(input).expect(409);
    await request(app).put("/api/shows/" + id).send({...input, status: "done", genres: ["Action"]}).expect(200);
    const updated = await request(app).get("/api/shows/" + id).expect(200);
    assert.deepEqual(updated.body.genres, ["Action"]);
    await request(app).delete("/api/shows/" + id).expect(204);
    await request(app).get("/api/shows/" + id).expect(404);
    const parent = seed.find(x => x.title === "Breaking Bad").id;
    const review = { author: "Integration test", score: 9, text: "A great series." };
    await request(app).post("/api/shows/" + parent + "/reviews").send(review).expect(201);
    await request(app).post("/api/shows/" + parent + "/reviews").send(review).expect(409);
    const child = await request(app).get("/api/shows/" + parent + "/reviews").expect(200);
    assert.ok(child.body.some(x => x.author === review.author));
    const detail = await request(app).get("/api/shows/" + parent).expect(200);
    assert.equal(detail.body.reviews.length, child.body.length);
    const restricted = await request(app).delete("/api/shows/" + parent).expect(409);
    assert.equal(restricted.body.error, "Conflict");
    await request(app).post("/api/shows/" + parent + "/reviews").send({...review, score: 99}).expect(400);
});
test("pagination, filters and SQL injection remain safe", async () => {
    await request(app).get("/api/shows?limit=51").expect(400);
    const page = await request(app).get("/api/shows?limit=2&page=2").expect(200);
    assert.equal(page.body.meta.page, 2);
    assert.equal(page.body.data.length, 2);
    const injected = await request(app).get("/api/shows").query({q: "' OR 1=1 --"}).expect(200);
    assert.equal(injected.body.meta.total, 0);
    await request(app).get("/api/shows").query({sort: "title; DROP TABLE shows"}).expect(400);
});
test("transaction rolls back show and prior genre when database CHECK fails", async () => {
    const title = "Rollback demonstration";
    const genre = "A new rollback genre";
    const count = await pool.query("SELECT count(*)::int AS n FROM shows");
    await assert.rejects(repository.create({ title, type: "movie", year: 2024, status: "plan", rating: 8, genres: [genre, "z".repeat(51)] }), { code: "23514" });
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM shows")).rows[0].n, count.rows[0].n);
    assert.equal((await pool.query("SELECT id FROM shows WHERE title=$1", [title])).rowCount, 0);
    assert.equal((await pool.query("SELECT id FROM genres WHERE name=$1", [genre])).rowCount, 0);
});
test("genre report uses real related data and supports date filtering", async () => {
    const result = await request(app).get("/api/reports/genres").expect(200);
    assert.ok(result.body.some(row => row.genre === "Drama" && row.showCount >= 3 && row.averageRating > 0));
    const empty = await request(app).get("/api/reports/genres?from=1900-01-01&to=1900-12-31").expect(200);
    assert.ok(empty.body.every(row => row.showCount === 0));
    await request(app).get("/api/reports/genres?from=2026-12-30&to=2026-12-01").expect(400);
});
test("TVMaze clean data, computed count, cache, enrichment and 400/404/502/504", async () => {
    const start = upstreamCalls;
    const first = await request(app).get("/api/external/tvmaze?q=Breaking%20Bad").expect(200);
    assert.equal(first.headers["x-cache"], "MISS");
    assert.equal(first.body.episodeCount, 2);
    assert.equal(first.body.premiereYear, 2008);
    assert.equal(first.body.extra, undefined);
    assert.equal(upstreamCalls, start + 2);
    const second = await request(app).get("/api/external/tvmaze?q=breaking%20bad").expect(200);
    assert.equal(second.headers["x-cache"], "HIT");
    assert.equal(upstreamCalls, start + 2);
    const parent = seed.find(x => x.title === "Breaking Bad").id;
    const enriched = await request(app).get("/api/shows/" + parent + "?include=external").expect(200);
    assert.equal(enriched.body.external.episodeCount, 2);
    await request(app).get("/api/external/tvmaze?q=x").expect(400);
    assert.equal(upstreamCalls, start + 2);
    await request(app).get("/api/external/tvmaze?q=missing").expect(404);
    await request(app).get("/api/external/tvmaze").query({q: "server error"}).expect(502);
    await request(app).get("/api/external/tvmaze").query({q: "invalid json"}).expect(502);
    await request(app).get("/api/external/tvmaze?q=slow").expect(504);
});
