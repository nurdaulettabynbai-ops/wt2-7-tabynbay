const service = require("../services/shows.service");

async function loadItem(req, res, next) {
    req.item = await service.findById(req.params.id);
    next();
}

module.exports = loadItem;
