require("dotenv").config({ quiet: true });
const { Pool } = require("pg");

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
    max: 10
});
pool.on("error", error => console.error("Idle database connection:", error.message));
module.exports = pool;
