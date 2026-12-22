const router = require("express").Router();
const controller = require("../controllers/shows.controller");
const loadItem = require("../middlewares/load-item");
const { validate } = require("../middlewares/validate");
const { showSchema } = require("../schemas/show.schema");

router.get("/", controller.list);
router.get("/new", controller.newForm);
router.post("/", controller.prepareForm, validate(showSchema), controller.create);
router.get("/:id", loadItem, controller.show);
router.get("/:id/edit", loadItem, controller.editForm);
router.post("/:id", loadItem, controller.prepareForm, validate(showSchema), controller.update);
router.post("/:id/delete", loadItem, controller.remove);

module.exports = router;
