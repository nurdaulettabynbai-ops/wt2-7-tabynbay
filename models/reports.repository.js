const pool = require("../db/pool");

const GENRE_REPORT_SQL = `
SELECT g.name AS genre,
       count(s.id)::int AS "showCount",
       count(s.id) FILTER (WHERE s.status = 'done')::int AS "completedCount",
       round(avg(s.rating)::numeric, 2)::float8 AS "averageRating"
FROM genres g
LEFT JOIN show_genres sg ON sg.genre_id = g.id
LEFT JOIN shows s ON s.id = sg.show_id
    AND ($1::date IS NULL OR s.created_at >= $1::date)
    AND ($2::date IS NULL OR s.created_at < ($2::date + 1))
GROUP BY g.id, g.name
ORDER BY "showCount" DESC, g.name`;

async function genres(from, to) {
    return (await pool.query(GENRE_REPORT_SQL, [from, to])).rows;
}
module.exports = { genres, GENRE_REPORT_SQL };
