const service = require("../services/shows.service");
const { TYPES, STATUSES, MAX_YEAR } = require("../schemas/show.schema");

const labels = { created: "Show added to your watchlist.", updated: "Show updated.", deleted: "Show removed." };

function flash(req) {
    return typeof req.query.msg === "string" && Object.hasOwn(labels, req.query.msg) ? labels[req.query.msg] : "";
}

function formLocals(values, id) {
    const safeValues = {};
    for (const key of ["title", "type", "year", "genres", "status", "rating"]) {
        const value = values[key];
        safeValues[key] = typeof value === "string" || typeof value === "number" ? value : Array.isArray(value) ? value.filter(v => typeof v === "string").join(", ") : "";
    }
    return { title: id ? "Edit show" : "Add a show", values: safeValues, action: id ? "/shows/" + id : "/shows", types: TYPES, statuses: STATUSES, maxYear: MAX_YEAR, errors: {}, message: "" };
}

function prepareForm(req, res, next) {
    res.locals.form = { view: "shows/form", locals: formLocals(req.body || {}, req.item?.id) };
    next();
}

async function list(req, res) {
    const result = await service.list(req.query, !req.path.startsWith("/api/") && !req.baseUrl.startsWith("/api"));
    if (req.baseUrl.startsWith("/api")) return res.json(result.items);
    const pageLink = page => "/shows?" + new URLSearchParams({ q: result.options.q, status: result.options.status, type: result.options.type, sort: result.options.sort, order: result.options.order, page: String(page), limit: String(result.options.limit) }).toString();
    res.render("shows/list", { title: "Your watchlist", ...result, types: TYPES, statuses: STATUSES, flash: flash(req), pageLink });
}

function show(req, res) {
    if (req.baseUrl.startsWith("/api")) return res.json(req.item);
    res.render("shows/show", { title: req.item.title, item: req.item, flash: flash(req) });
}

function newForm(req, res) {
    res.render("shows/form", formLocals({ type: "movie", status: "plan" }));
}

function editForm(req, res) {
    res.render("shows/form", formLocals(req.item, req.item.id));
}

async function create(req, res) {
    const item = await service.create(req.validated);
    res.redirect(303, "/shows/" + item.id + "?msg=created");
}

async function update(req, res) {
    const item = await service.update(req.item.id, req.validated);
    res.redirect(303, "/shows/" + item.id + "?msg=updated");
}

async function remove(req, res) {
    await service.remove(req.item.id);
    res.redirect(303, "/shows?msg=deleted");
}

module.exports = { list, show, newForm, editForm, create, update, remove, prepareForm };
