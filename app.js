const express = require("express");
const path = require("node:path");
const student = require("./lib/student");
const logger = require("./middlewares/logger");
const notFound = require("./middlewares/not-found");
const errorHandler = require("./middlewares/error-handler");

const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.locals.student = student;
app.disable("x-powered-by");

app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public"), { index: false }));
app.use(logger);
app.use("/", require("./routes/pages.routes"));
app.use("/shows", require("./routes/shows.routes"));
app.use("/calculator", require("./routes/calculator.routes"));
app.use("/api", require("./routes/api.routes"));
const { AppError } = require("./lib/errors");
const legacyMethods = {
    "/calculate": "POST",
    "/about": "GET",
    "/history": "GET",
    "/api/calculate": "GET",
    "/api/history": "GET, DELETE",
    "/api/history.csv": "GET"
};
app.all(Object.keys(legacyMethods), (req, res, next) => {
    res.set("Allow", legacyMethods[req.path.replace(/\/$/, "")]);
    next(new AppError("MethodNotAllowed", "The HTTP method is not allowed."));
});
app.use(notFound);
app.use(errorHandler);

module.exports = app;
