const { AppError } = require("../lib/errors");

function notFound(req, res, next) {
    next(new AppError("NotFound", "The requested page does not exist."));
}

module.exports = notFound;
