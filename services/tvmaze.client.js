const { AppError } = require("../lib/errors");

const TTL_MS = 10 * 60 * 1000;
const MAX_CACHE = 200;
const cache = new Map();

function validateQuery(q) {
    if (typeof q !== "string" || q.trim().length < 2 || q.trim().length > 200) {
        throw new AppError("ValidationError", "q must contain 2–200 characters.");
    }
    return q.trim();
}

async function fetchJson(url, signal) {
    try {
        const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
        if (response.status === 404) throw new AppError("NotFound", "TVMaze could not find this show.");
        if (!response.ok) throw new AppError("BadGateway", "TVMaze returned an unsuccessful response.");
        return await response.json();
    } catch (error) {
        if (error instanceof AppError) throw error;
        if (signal.aborted || error.name === "TimeoutError" || error.name === "AbortError") {
            throw new AppError("GatewayTimeout", "TVMaze did not respond within five seconds.");
        }
        console.error("TVMaze request failed:", error.message);
        throw new AppError("BadGateway", "TVMaze is unavailable or returned invalid JSON.");
    }
}

async function lookup(rawQuery) {
    const q = validateQuery(rawQuery);
    const base = (process.env.TVMAZE_BASE_URL || "https://api.tvmaze.com").replace(/\/+$/, "");
    const key = base + "|" + q.toLowerCase();
    const cached = cache.get(key);
    if (cached && Date.now() - cached.fetchedAt < TTL_MS) {
        return { data: cached.data, cache: "HIT" };
    }
    if (cached) cache.delete(key);
    let url;
    try {
        url = new URL(base + "/singlesearch/shows");
        url.searchParams.set("q", q);
    } catch {
        throw new AppError("BadGateway", "Invalid TVMaze server configuration.");
    }
    const signal = AbortSignal.timeout(5000);
    const show = await fetchJson(url, signal);
    if (!show || !Number.isInteger(show.id) || typeof show.name !== "string" || !Array.isArray(show.genres)) {
        throw new AppError("BadGateway", "TVMaze returned unexpected show data.");
    }
    const episodes = await fetchJson(base + "/shows/" + show.id + "/episodes", signal);
    if (!Array.isArray(episodes)) throw new AppError("BadGateway", "TVMaze returned unexpected episode data.");
    const year = typeof show.premiered === "string" && /^\d{4}-/.test(show.premiered) ? Number(show.premiered.slice(0, 4)) : null;
    const data = {
        id: show.id,
        title: show.name,
        premiereYear: year,
        genres: show.genres.filter(g => typeof g === "string"),
        poster: typeof show.image?.medium === "string" ? show.image.medium : null,
        episodeCount: episodes.length,
        language: typeof show.language === "string" ? show.language : null
    };
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(key, { data, fetchedAt: Date.now() });
    return { data, cache: "MISS" };
}

module.exports = { lookup };
