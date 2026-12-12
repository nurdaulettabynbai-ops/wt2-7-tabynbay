function validate(input) {
    const errors = {};
    const values = {};
    function numberField(key, min, max, integer, message) {
        const raw = input[key];
        if ((typeof raw !== "string" && typeof raw !== "number") || String(raw).trim() === "") {
            errors[key] = message;
            return;
        }
        const value = Number(raw);
        if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
            errors[key] = message;
            return;
        }
        values[key] = value;
    }
    numberField("episodes", 1, 10000, true, "Episodes must be an integer between 1 and 10000.");
    numberField("episodeLength", 1, 600, true, "Episode length must be an integer between 1 and 600 minutes.");
    numberField("hoursPerDay", 0.5, 24, false, "Hours per day must be between 0.5 and 24.");
    const startDate = input.startDate;
    const date = new Date(startDate + "T00:00:00Z");
    if (typeof startDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
        !Number.isFinite(date.getTime()) || date.toISOString().split("T")[0] !== startDate ||
        startDate < "1900-01-01" || startDate > "9400-12-31") {
        errors.startDate = "Enter a valid date between 1900-01-01 and 9400-12-31.";
    } else {
        values.startDate = startDate;
    }
    return { ok: Object.keys(errors).length === 0, values, errors };
}

module.exports = { validate };
