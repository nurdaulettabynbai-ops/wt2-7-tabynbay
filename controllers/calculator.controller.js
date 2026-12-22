const { calculate } = require("../lib/calculator");
const { validate } = require("../lib/validate");
const { getHistory, saveHistory, clearHistory } = require("../lib/storage");
const { AppError } = require("../lib/errors");

function locals(values = {}, result = null) {
    return { title: "Binge time calculator", values, result, errors: {}, message: "" };
}

function check(input, res, html) {
    const validation = validate(input);
    if (!validation.ok) {
        if (html) res.locals.form = { view: "calculator", locals: locals(input) };
        throw new AppError("ValidationError", "Check your calculation inputs.", validation.errors);
    }
    return validation.values;
}

function index(req, res) {
    if (!Object.keys(req.query).length) return res.render("calculator", locals());
    const input = check(req.query, res, true);
    res.render("calculator", locals(input, calculate(input)));
}

async function submit(req, res) {
    const input = check(req.body || {}, res, true);
    const result = calculate(input);
    await saveHistory(input, result);
    res.redirect(303, "/calculator?" + new URLSearchParams(input).toString());
}

async function apiCalculate(req, res) {
    const input = check(req.query, res, false);
    const result = calculate(input);
    const record = await saveHistory(input, result);
    res.json({ input, result, calculatedAt: record.createdAt });
}

async function history(req, res) {
    res.render("history", { title: "Calculation history", records: await getHistory(10) });
}

async function apiHistory(req, res) {
    const raw = req.query.limit ?? "20";
    if (typeof raw !== "string" || !/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 100) throw new AppError("ValidationError", "Invalid history limit.");
    res.json(await getHistory(Number(raw)));
}

async function deleteHistory(req, res) {
    await clearHistory();
    res.status(204).end();
}

async function exportHistory(req, res) {
    const records = await getHistory(Infinity);
    const rows = [["id", "episodes", "episodeLength", "hoursPerDay", "startDate", "totalMinutes", "days", "finishDate", "category", "createdAt"], ...records.map(r => [r.id, r.input.episodes, r.input.episodeLength, r.input.hoursPerDay, r.input.startDate, r.result.totalMinutes, r.result.days, r.result.finishDate, r.result.category, r.createdAt])];
    const csv = rows.map(row => row.map(value => '"' + String(value ?? "").replaceAll('"', '""') + '"').join(",")).join("\r\n");
    res.type("text/csv").attachment("history.csv").send(csv);
}

module.exports = { index, submit, apiCalculate, history, apiHistory, deleteHistory, exportHistory };
