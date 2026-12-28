const pool = require("../db/pool");

const columns = 'id, show_id AS "showId", author, score, text, created_at AS "createdAt"';

async function list(showId) {
    const result = await pool.query(`SELECT ${columns} FROM reviews WHERE show_id=$1 ORDER BY created_at,id`, [showId]);
    return result.rows;
}

async function create(showId, input) {
    const result = await pool.query(`INSERT INTO reviews(show_id,author,score,text)
        VALUES($1,$2,$3,$4) RETURNING ${columns}`, [showId,input.author,input.score,input.text]);
    return result.rows[0];
}

module.exports = { list, create };
