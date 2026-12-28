const pool = require("./pool");
const repository = require("../models/shows.repository");
const { randomUUID } = require("node:crypto");

async function demonstrate() {
    const title = "Rollback demo " + randomUUID();
    const genre = "A demo " + randomUUID();
    console.log("Creating a show and genres inside one transaction...");
    try {
        // Deliberately bypass HTTP validation to demonstrate the database CHECK.
        await repository.create({ title, type: "movie", year: 2024, status: "plan",
            rating: 8, genres: [genre, "z".repeat(51)] });
        throw new Error("Expected the database to reject the invalid genre.");
    } catch (error) {
        if (error.code !== "23514") throw error;
        console.log("Second genre insert failed (23514 CHECK violation). ROLLBACK executed.");
    }
    const showCount = await pool.query("SELECT count(*)::int AS n FROM shows WHERE title=$1", [title]);
    const genreCount = await pool.query("SELECT count(*)::int AS n FROM genres WHERE name=$1", [genre]);
    console.log("Persisted new shows:", showCount.rows[0].n);
    console.log("Persisted new genres:", genreCount.rows[0].n);
    if (showCount.rows[0].n || genreCount.rows[0].n) throw new Error("Rollback was incomplete.");
}
demonstrate().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => pool.end());
