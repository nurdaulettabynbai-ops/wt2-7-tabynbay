const router = require("express").Router();
const api = require("../controllers/api.controller");
const calculator = require("../controllers/calculator.controller");
const { validate } = require("../middlewares/validate");
const { showSchema } = require("../schemas/show.schema");
const { reviewSchema } = require("../schemas/review.schema");

router.get("/shows", api.list);
router.post("/shows", validate(showSchema), api.create);
router.get("/shows/:id", api.detail);
router.put("/shows/:id", validate(showSchema), api.update);
router.delete("/shows/:id", api.remove);
router.get("/shows/:id/reviews", api.listReviews);
router.post("/shows/:id/reviews", validate(reviewSchema), api.createReview);
router.get("/reports/genres", api.genreReport);
router.get("/external/tvmaze", api.external);

router.get("/calculate", calculator.apiCalculate);
router.get("/history", calculator.apiHistory);
router.delete("/history", calculator.deleteHistory);
router.get("/history.csv", calculator.exportHistory);

module.exports = router;
