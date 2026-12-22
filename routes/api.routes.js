const router = require("express").Router();
const shows = require("../controllers/shows.controller");
const calculator = require("../controllers/calculator.controller");
const loadItem = require("../middlewares/load-item");

router.get("/shows", shows.list);
router.get("/shows/:id", loadItem, shows.show);
router.get("/calculate", calculator.apiCalculate);
router.get("/history", calculator.apiHistory);
router.delete("/history", calculator.deleteHistory);
router.get("/history.csv", calculator.exportHistory);

module.exports = router;
