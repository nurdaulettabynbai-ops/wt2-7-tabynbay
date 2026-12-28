const shows = require("./shows.service");
const repository = require("../models/reviews.repository");

async function list(id) {
    await shows.findById(id);
    return repository.list(id);
}

async function create(id, input) {
    await shows.findById(id);
    return repository.create(id, input);
}

module.exports = { list, create };
