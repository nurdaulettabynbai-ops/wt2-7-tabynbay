const repository = require("../models/shows.repository");
const { STATUSES, TYPES } = require("../schemas/show.schema");
const { AppError } = require("../lib/errors");

const SORT_FIELDS = ["title", "year", "rating", "createdAt"];

function getOptions(query = {}, paginate = true) {
    const q = query.q ?? "";
    const status = query.status ?? "";
    const type = query.type ?? "";
    const sort = query.sort ?? "title";
    const order = query.order ?? "asc";
    const rawPage = query.page ?? "1";
    const rawLimit = query.limit ?? "8";
    const errors = {};
    if (typeof q !== "string" || q.length > 200) errors.q = "Search must be text up to 200 characters.";
    if (status !== "" && !STATUSES.includes(status)) errors.status = "Unknown status.";
    if (type !== "" && !TYPES.includes(type)) errors.type = "Unknown type.";
    if (!SORT_FIELDS.includes(sort)) errors.sort = "Invalid sort field.";
    if (!["asc", "desc"].includes(order)) errors.order = "Order must be asc or desc.";
    if (typeof rawPage !== "string" || !/^\d+$/.test(rawPage) || !Number.isSafeInteger(Number(rawPage)) || Number(rawPage) < 1) errors.page = "Page must be a positive integer.";
    if (typeof rawLimit !== "string" || !/^\d+$/.test(rawLimit) || Number(rawLimit) < 1 || Number(rawLimit) > 50) errors.limit = "Limit must be between 1 and 50.";
    if (Object.keys(errors).length) throw new AppError("ValidationError", "Invalid list options.", errors);
    return { q: q.trim(), status, type, sort, order, page: Number(rawPage), limit: Number(rawLimit), clampPage: paginate };
}

async function list(query, clampPage = true) {
    const options = getOptions(query, clampPage);
    const { items, total, pages, page } = await repository.list(options);
    options.page = page;
    return { items, options, total, pages };
}

function validateId(id) {
    if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        throw new AppError("ValidationError", "Invalid show ID (expected UUID).");
    }
}

function requireRecord(record) {
    if (!record) throw new AppError("NotFound", "This show was not found.");
    return record;
}

async function findById(id) {
    validateId(id);
    return requireRecord(await repository.findById(id));
}

function create(input) {
    return repository.create(input);
}

async function update(id, input) {
    validateId(id);
    return requireRecord(await repository.update(id, input));
}

async function remove(id) {
    validateId(id);
    requireRecord(await repository.remove(id));
}

module.exports = { list, findById, create, update, remove, validateId };
