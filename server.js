const pool = require("./db/pool");
const app = require("./app");
const port = process.env.PORT || 3000;

async function start() {
    if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env first.");
    await pool.query("SELECT 1 FROM shows LIMIT 1");
    const server = app.listen(port, () => console.log("WatchFlow is running at http://localhost:" + port));
    let closing = false;
    function shutdown() {
        if (closing) return;
        closing = true;
        server.close(async () => {
            await pool.end();
            console.log("Database pool closed.");
        });
    }
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
}
start().catch(async error => {
    console.error("Startup failed:", error.message);
    await pool.end();
    process.exitCode = 1;
});
