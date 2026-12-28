const pool = require("../db/pool");
const { AppError } = require("../lib/errors");

const SORT_FIELDS = Object.freeze({ title: "lower(s.title)", year: "s.year", rating: "s.rating", createdAt: "s.created_at" });
const FIELDS = "s.id, s.title, s.type, s.year, s.status, s.rating, s.created_at, s.updated_at";
const GENRES = "COALESCE(jsonb_agg(DISTINCT g.name) FILTER (WHERE g.id IS NOT NULL), '[]'::jsonb) AS genres";
const FILTER = `WHERE ($1 = '' OR strpos(lower(s.title), lower($1)) > 0
    OR strpos(lower(s.type), lower($1)) > 0 OR strpos(lower(s.status), lower($1)) > 0
    OR EXISTS (SELECT 1 FROM show_genres sg2 JOIN genres g2 ON g2.id = sg2.genre_id
        WHERE sg2.show_id = s.id AND strpos(lower(g2.name), lower($1)) > 0))
    AND ($2 = '' OR s.status = $2) AND ($3 = '' OR s.type = $3)`;
const JOINS = "LEFT JOIN show_genres sg ON sg.show_id = s.id LEFT JOIN genres g ON g.id = sg.genre_id";

function toShow(row) {
    return {
        id: row.id, title: row.title, type: row.type, year: row.year, genres: row.genres,
        status: row.status, rating: row.rating, createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString(),
        ...(row.reviews !== undefined ? { reviews: row.reviews } : {})
    };
}

async function list(options) {
    if (!Object.hasOwn(SORT_FIELDS, options.sort)) throw new AppError("ValidationError", "Invalid sort field.");
    const sort = SORT_FIELDS[options.sort];
    const order = options.order === "desc" ? "DESC" : "ASC";
    const params = [options.q, options.status, options.type];
    const count = await pool.query(`SELECT count(*)::int AS total FROM shows s ${FILTER}`, params);
    const total = count.rows[0].total;
    const pages = Math.max(1, Math.ceil(total / options.limit));
    // HTML pagination clamps to the final page; JSON preserves the requested page.
    const page = options.clampPage ? Math.min(options.page, pages) : options.page;
    if (page > pages) return { items: [], total, pages, page };
    const result = await pool.query(`SELECT ${FIELDS}, ${GENRES}
        FROM shows s ${JOINS} ${FILTER} GROUP BY s.id
        ORDER BY ${sort} ${order} NULLS LAST, s.id
        LIMIT $4 OFFSET $5`, [...params, options.limit, (page - 1) * options.limit]);
    return { items: result.rows.map(toShow), total, pages, page };
}

async function findById(id, client = pool) {
    // A single SQL statement joins genres and reviews (no N+1 queries).
    const result = await client.query(`SELECT ${FIELDS}, ${GENRES},
        COALESCE(jsonb_agg(DISTINCT jsonb_build_object(
            'id', r.id, 'author', r.author, 'score', r.score, 'text', r.text,
            'createdAt', r.created_at
        )) FILTER (WHERE r.id IS NOT NULL), '[]'::jsonb) AS reviews
        FROM shows s ${JOINS} LEFT JOIN reviews r ON r.show_id = s.id
        WHERE s.id = $1 GROUP BY s.id`, [id]);
    return result.rows.length ? toShow(result.rows[0]) : null;
}

async function transaction(work) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await work(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

async function assignGenres(client, showId, genres) {
    const unique = [...new Map(genres.map(name => [name.toLowerCase(), name])).values()];
    // Sort to acquire genre locks in a consistent order.
    unique.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    for (const name of unique) {
        const result = await client.query(`INSERT INTO genres(name) VALUES($1)
            ON CONFLICT (lower(name)) DO UPDATE SET name = genres.name RETURNING id`, [name]);
        await client.query("INSERT INTO show_genres(show_id, genre_id) VALUES($1, $2)", [showId, result.rows[0].id]);
    }
}

async function create(input) {
    return transaction(async client => {
        const result = await client.query(`INSERT INTO shows(title,type,year,status,rating)
            VALUES($1,$2,$3,$4,$5) RETURNING id`, [input.title, input.type, input.year, input.status, input.rating]);
        const id = result.rows[0].id;
        await assignGenres(client, id, input.genres);
        return findById(id, client);
    });
}

async function update(id, input) {
    return transaction(async client => {
        const result = await client.query(`UPDATE shows SET title=$1,type=$2,year=$3,status=$4,rating=$5,updated_at=now()
            WHERE id=$6 RETURNING id`, [input.title, input.type, input.year, input.status, input.rating, id]);
        if (!result.rowCount) return null;
        await client.query("DELETE FROM show_genres WHERE show_id=$1", [id]);
        await assignGenres(client, id, input.genres);
        return findById(id, client);
    });
}

async function remove(id) {
    return (await pool.query("DELETE FROM shows WHERE id=$1", [id])).rowCount > 0;
}
module.exports = { list, findById, create, update, remove };
