const router = require("express").Router();
const controller = require("../controllers/calculator.controller");

router.get("/", controller.index);
router.post("/", controller.submit);

module.exports = router;
