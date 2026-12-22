const fs = require("node:fs/promises");
const path = require("node:path");

const filePath = process.env.SHOWS_DATA_FILE || path.join(__dirname, "../data/shows.json");
let queue = Promise.resolve();

function runQueued(task) {
    const operation = queue.then(task);
    queue = operation.catch(() => {});
    return operation;
}

async function read() {
    const records = JSON.parse(await fs.readFile(filePath, "utf8"));
    if (!Array.isArray(records)) throw new Error("Invalid shows storage");
    return records;
}

function findAll() {
    return runQueued(read);
}

function mutate(change) {
    return runQueued(async () => {
        const records = await read();
        const result = change(records);
        await fs.writeFile(filePath + ".tmp", JSON.stringify(records, null, 2) + "\n", "utf8");
        await fs.rename(filePath + ".tmp", filePath);
        return result;
    });
}

module.exports = { findAll, mutate };
