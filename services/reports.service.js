const { validateFields } = require("../middlewares/validate");
const { AppError } = require("../lib/errors");
const repository = require("../models/reports.repository");

async function genres(query) {
    const { values, errors } = validateFields({
        from: { type: "date" }, to: { type: "date" }
    }, query);
    if (values.from && values.to && values.from > values.to) errors.to = "End date must not precede start date.";
    if (Object.keys(errors).length) throw new AppError("ValidationError", "Invalid report date range.", errors);
    return repository.genres(values.from, values.to);
}

module.exports = { genres };
