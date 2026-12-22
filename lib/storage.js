const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { calculate } = require("./calculator");
const student = require("./student");

const historyPath = process.env.HISTORY_DATA_FILE || path.join(__dirname, "../data/history.json");
let queue = Promise.resolve();

function runQueued(task) {
    const operation = queue.then(task);
    queue = operation.catch(() => {});
    return operation;
}

async function writeHistory(history) {
    await fs.mkdir(path.dirname(historyPath), { recursive: true });
    const temporary = historyPath + ".tmp";
    await fs.writeFile(temporary, JSON.stringify(history, null, 2), "utf8");
    await fs.rename(temporary, historyPath);
}

async function readHistory() {
    try {
        const history = JSON.parse(await fs.readFile(historyPath, "utf8"));
        if (!Array.isArray(history) || history.some(record => !record || !record.input || !record.result || typeof record.id !== "string" || typeof record.createdAt !== "string")) {
            throw new Error("Invalid history format");
        }
        return history;
    } catch (error) {
        if (error.code === "ENOENT") {
            await writeHistory([]);
            return [];
        }
        console.error("History error:", error.message);
        throw error;
    }
}

function getHistory(limit = 20) {
    return runQueued(async () => (await readHistory()).slice().reverse().slice(0, limit));
}

function saveHistory(input, result) {
    return runQueued(async () => {
        const history = await readHistory();
        const record = { id: randomUUID(), input, result, createdAt: new Date().toISOString() };
        history.push(record);
        await writeHistory(history);
        return record;
    });
}

function clearHistory() {
    return runQueued(async () => {
        await readHistory();
        await writeHistory([]);
    });
}

function seedHistory() {
    return runQueued(async () => {
        const history = await readHistory();
        const input = { episodes: 24, episodeLength: 45, hoursPerDay: 3, startDate: "2026-12-11" };
        const existing = history.find(record => record.seed === true);
        if (existing) {
            existing.studentName = student.name;
            existing.studentId = student.id;
        } else {
            history.push({ id: randomUUID(), input, result: calculate(input), createdAt: new Date().toISOString(), seed: true, studentName: student.name, studentId: student.id });
        }
        await writeHistory(history);
    });
}

module.exports = { getHistory, saveHistory, clearHistory, seedHistory };
