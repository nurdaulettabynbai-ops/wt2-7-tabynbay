const router = require("express").Router();
const calculator = require("../controllers/calculator.controller");
const student = require("../lib/student");

router.get("/", (req, res) => res.render("home", { title: "WatchFlow" }));
router.get("/about", (req, res) => res.render("about", { title: "About WatchFlow", student }));
router.get("/history", calculator.history);
router.post("/calculate", calculator.submit);

module.exports = router;
