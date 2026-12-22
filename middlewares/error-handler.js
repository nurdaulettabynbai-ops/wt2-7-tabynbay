const statuses = { ValidationError: 400, NotFound: 404, Conflict: 409, PayloadTooLarge: 413, MethodNotAllowed: 405 };
const messages = { 400: "Bad request", 404: "Page not found", 405: "Method not allowed", 409: "Conflict", 413: "Request body too large", 500: "Internal server error" };

function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    const parserStatus = [400, 404, 409, 413].includes(err.status) ? err.status : 500;
    const status = statuses[err.code] || parserStatus;
    if (status === 500) console.error(err.stack);
    const message = status === 500 ? "Something went wrong. Please try again." : err.message || messages[status];
    const errors = err.details || {};
    if (req.path.startsWith("/api/")) {
        const error = status === 500 ? "InternalServerError" : (statuses[err.code] ? err.code : status === 413 ? "PayloadTooLarge" : "ValidationError");
        return res.status(status).json({ error, message, ...(Object.keys(errors).length ? { details: errors } : {}) });
    }
    if ((status === 400 || status === 409) && res.locals.form) {
        const form = res.locals.form;
        return res.status(status).render(form.view, { ...form.locals, errors, message });
    }
    res.status(status).render("error", { title: messages[status], status, message, errors });
}

module.exports = errorHandler;
