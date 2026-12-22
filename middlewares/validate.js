const { AppError } = require("../lib/errors");

function validateFields(schema, input = {}) {
    const values = {};
    const errors = {};
    for (const [field, rule] of Object.entries(schema)) {
        const raw = input[field];
        if (raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "")) {
            if (rule.required) errors[field] = "This field is required.";
            else values[field] = null;
            continue;
        }
        let value = raw;
        let valid = true;
        if (rule.type === "string") {
            valid = typeof raw === "string";
            if (valid) value = raw.trim();
        } else if (rule.type === "number" || rule.type === "integer") {
            valid = typeof raw === "string" || typeof raw === "number";
            value = valid ? Number(raw) : NaN;
            valid = Number.isFinite(value) && (rule.type !== "integer" || Number.isInteger(value));
        } else if (rule.type === "enum") {
            valid = typeof raw === "string" && rule.values.includes(raw);
        } else if (rule.type === "date") {
            const date = new Date(typeof raw === "string" ? raw + "T00:00:00Z" : NaN);
            valid = typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === raw;
        } else if (rule.type === "array") {
            const entries = typeof raw === "string" ? raw.split(",") : raw;
            valid = Array.isArray(entries) && entries.every(entry => typeof entry === "string");
            if (valid) {
                value = [...new Set(entries.map(entry => entry.trim()).filter(Boolean))];
                valid = value.every(entry => entry.length <= (rule.itemMax ?? Infinity));
            }
        } else {
            valid = false;
        }
        if (!valid) {
            errors[field] = rule.type === "enum" ? "Choose one of: " + rule.values.join(", ") : "Enter a valid " + rule.type + ".";
            continue;
        }
        const size = rule.type === "string" || rule.type === "array" ? value.length : value;
        if (rule.min !== undefined && size < rule.min) errors[field] = "Minimum: " + rule.min + ".";
        else if (rule.max !== undefined && size > rule.max) errors[field] = "Maximum: " + rule.max + ".";
        else values[field] = value;
    }
    return { values, errors };
}

function validate(schema) {
    return (req, res, next) => {
        const { values, errors } = validateFields(schema, req.body || {});
        if (Object.keys(errors).length) return next(new AppError("ValidationError", "Check the highlighted fields.", errors));
        req.validated = values;
        next();
    };
}

module.exports = { validate, validateFields };
