const { randomUUID } = require("node:crypto");
const repository = require("../models/shows.repository");
const { STATUSES, TYPES } = require("../schemas/show.schema");
const { AppError } = require("../lib/errors");

const SORT_FIELDS = ["title", "year", "rating", "createdAt"];

function normalize(text) {
    return text.trim().toLowerCase();
}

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
    if (typeof rawLimit !== "string" || !/^\d+$/.test(rawLimit) || Number(rawLimit) < 1 || Number(rawLimit) > 100) errors.limit = "Limit must be between 1 and 100.";
    if (Object.keys(errors).length) throw new AppError("ValidationError", "Invalid list options.", errors);
    return { q: q.trim(), status, type, sort, order, page: Number(rawPage), limit: Number(rawLimit), paginate: paginate || query.page !== undefined || query.limit !== undefined };
}

async function list(query, paginate = true) {
    const options = getOptions(query, paginate);
    let items = await repository.findAll();
    items = items.filter(item => {
        const text = [item.title, item.type, item.status, ...item.genres].join(" ").toLowerCase();
        return text.includes(options.q.toLowerCase()) && (!options.status || item.status === options.status) && (!options.type || item.type === options.type);
    });
    items.sort((a, b) => {
        const x = a[options.sort];
        const y = b[options.sort];
        if (x == null && y != null) return 1;
        if (y == null && x != null) return -1;
        const comparison = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""));
        return (options.order === "asc" ? comparison : -comparison) || a.id.localeCompare(b.id);
    });
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / options.limit));
    if (options.paginate) {
        options.page = Math.min(options.page, pages);
        items = items.slice((options.page - 1) * options.limit, options.page * options.limit);
    }
    return { items, options, total, pages };
}

async function findById(id) {
    const record = (await repository.findAll()).find(item => item.id === id);
    if (!record) throw new AppError("NotFound", "This show was not found.");
    return record;
}

function ensureUnique(records, input, ignoreId) {
    if (records.some(item => item.id !== ignoreId && normalize(item.title) === normalize(input.title) && item.type === input.type && item.year === input.year)) {
        throw new AppError("Conflict", "A show with this title, type and release year already exists.", { title: "This show is already in your watchlist." });
    }
}

function create(input) {
    return repository.mutate(records => {
        ensureUnique(records, input);
        const now = new Date().toISOString();
        const record = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
        records.push(record);
        return record;
    });
}

function update(id, input) {
    return repository.mutate(records => {
        const index = records.findIndex(item => item.id === id);
        if (index < 0) throw new AppError("NotFound", "This show was not found.");
        ensureUnique(records, input, id);
        const record = { ...records[index], ...input, updatedAt: new Date().toISOString() };
        records[index] = record;
        return record;
    });
}

function remove(id) {
    return repository.mutate(records => {
        const index = records.findIndex(item => item.id === id);
        if (index < 0) throw new AppError("NotFound", "This show was not found.");
        records.splice(index, 1);
    });
}

module.exports = { list, findById, create, update, remove };
