const shows = require("../services/shows.service");
const reviews = require("../services/reviews.service");
const reports = require("../services/reports.service");
const tvmaze = require("../services/tvmaze.client");
const { AppError } = require("../lib/errors");

async function list(req, res) {
    const { items, total, options } = await shows.list(req.query, false);
    res.json({ data: items, meta: { page: options.page, limit: options.limit, total } });
}

async function detail(req, res) {
    const item = await shows.findById(req.params.id);
    if (req.query.include !== undefined && req.query.include !== "external") {
        throw new AppError("ValidationError", "include must be external.");
    }
    if (req.query.include === "external") {
        const result = await tvmaze.lookup(item.title);
        res.set("X-Cache", result.cache);
        item.external = result.data;
    }
    res.json(item);
}

async function create(req, res) {
    const item = await shows.create(req.validated);
    res.location("/api/shows/" + item.id).status(201).json(item);
}

async function update(req, res) {
    res.json(await shows.update(req.params.id, req.validated));
}

async function remove(req, res) {
    await shows.remove(req.params.id);
    res.status(204).end();
}

async function listReviews(req, res) {
    res.json(await reviews.list(req.params.id));
}

async function createReview(req, res) {
    res.status(201).json(await reviews.create(req.params.id, req.validated));
}

async function genreReport(req, res) {
    res.json(await reports.genres(req.query));
}

async function external(req, res) {
    const result = await tvmaze.lookup(req.query.q);
    res.set("X-Cache", result.cache).json(result.data);
}

module.exports = { list, detail, create, update, remove, listReviews, createReview, genreReport, external };
