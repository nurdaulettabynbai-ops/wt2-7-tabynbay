const TYPES = ["movie", "series"];
const STATUSES = ["plan", "watching", "done", "dropped"];
const MAX_YEAR = new Date().getFullYear() + 1;

const showSchema = {
    title: { type: "string", required: true, min: 2, max: 200 },
    type: { type: "enum", required: true, values: TYPES },
    year: { type: "integer", required: true, min: 1888, max: MAX_YEAR },
    genres: { type: "array", required: true, min: 1, max: 10, itemMax: 50 },
    status: { type: "enum", required: true, values: STATUSES },
    rating: { type: "number", required: false, min: 1, max: 10 }
};

module.exports = { TYPES, STATUSES, MAX_YEAR, showSchema };
