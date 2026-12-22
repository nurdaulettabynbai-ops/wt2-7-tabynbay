const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const request = require("supertest");

const directory = fs.mkdtempSync(path.join(os.tmpdir(), "watchflow-test-"));
process.env.SHOWS_DATA_FILE = path.join(directory, "shows.json");
process.env.HISTORY_DATA_FILE = path.join(directory, "history.json");
fs.copyFileSync(path.join(__dirname, "../data/shows.json"), process.env.SHOWS_DATA_FILE);
fs.writeFileSync(process.env.HISTORY_DATA_FILE, "[]");
const app = require("../app");
const { validateFields } = require("../middlewares/validate");
const { showSchema } = require("../schemas/show.schema");
const seed = JSON.parse(fs.readFileSync(process.env.SHOWS_DATA_FILE));
const valid = { title: "Test movie", type: "movie", year: "2025", genres: "Drama, Mystery", status: "plan", rating: "8.5" };
after(() => fs.rmSync(directory, { recursive: true, force: true }));

test("GET all shows, seeded data and UUID", async () => {
    const res = await request(app).get("/api/shows").expect(200);
    assert.ok(res.body.length >= 8);
    assert.match(res.body[0].id, /^[0-9a-f-]{36}$/);
});
test("API searches case-insensitively and filters by status", async () => {
    const res = await request(app).get("/api/shows").query({ q: "INTERSTELLAR", status: "done" }).expect(200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].title, "Interstellar");
});
test("API sorts by year descending", async () => {
    const res = await request(app).get("/api/shows?sort=year&order=desc").expect(200);
    assert.ok(res.body.every((x, i, all) => i === 0 || all[i - 1].year >= x.year));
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
    const missing = await request(app).get("/api/shows/missing").expect(404);
    assert.equal(missing.body.error, "NotFound");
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
    const stored = JSON.parse(fs.readFileSync(process.env.SHOWS_DATA_FILE));
    assert.equal(stored.find(r => r.id === id).status, "done");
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
test("damaged JSON produces generic 500 without leaking stack", async () => {
    const old = fs.readFileSync(process.env.SHOWS_DATA_FILE, "utf8");
    try {
        fs.writeFileSync(process.env.SHOWS_DATA_FILE, "invalid JSON");
        const result = await request(app).get("/api/shows").expect(500);
        assert.equal(result.body.error, "InternalServerError");
        assert.equal(result.body.message, "Something went wrong. Please try again.");
        assert.equal(result.body.stack, undefined);
    } finally {
        fs.writeFileSync(process.env.SHOWS_DATA_FILE, old);
    }
});
test("unsupported legacy HTTP method returns 405 with Allow header", async () => {
    const res = await request(app).post("/about").expect(405);
    assert.equal(res.headers.allow, "GET");
});
