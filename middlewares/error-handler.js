const statuses = { ValidationError: 400, NotFound: 404, Conflict: 409, PayloadTooLarge: 413, MethodNotAllowed: 405, BadGateway: 502, GatewayTimeout: 504 };
const messages = { 400: "Bad request", 404: "Page not found", 405: "Method not allowed", 409: "Conflict", 413: "Request body too large", 500: "Internal server error", 502: "Bad gateway", 504: "Gateway timeout" };

function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    let code = err.code;
    let message = err.message;
    let errors = err.details || {};
    if (["23505", "23503", "23001", "23514", "22P02", "23502"].includes(code)) {
        console.error("PostgreSQL rejected query:", err.code, err.message);
        errors = {};
        if (code === "23505") {
            code = "Conflict";
            message = "This record already exists.";
            if (err.constraint === "shows_title_type_year_unique") {
                message = "This show is already in your watchlist.";
                errors.title = message;
            }
        } else if (["23503", "23001"].includes(code) && (req.method === "DELETE" || req.path.endsWith("/delete"))) {
            code = "Conflict";
            message = "Cannot delete this show while reviews reference it.";
        } else {
            code = "ValidationError";
            message = "The data violates a database constraint.";
        }
    }
    const parserStatus = [400, 413].includes(err.status) ? err.status : 500;
    const status = statuses[code] || parserStatus;
    if (status === 500) {
        console.error(err.stack);
        code = "InternalServerError";
        message = "Something went wrong. Please try again.";
        errors = {};
    } else if (!statuses[code]) {
        code = status === 413 ? "PayloadTooLarge" : "ValidationError";
        message = messages[status];
        errors = {};
    }
    if (req.path.startsWith("/api/")) {
        return res.status(status).json({ error: code, message, ...(Object.keys(errors).length ? { details: errors } : {}) });
    }
    if ((status === 400 || status === 409) && res.locals.form) {
        const form = res.locals.form;
        return res.status(status).render(form.view, { ...form.locals, errors, message });
    }
    res.status(status).render("error", { title: messages[status], status, message, errors });
}

module.exports = errorHandler;
