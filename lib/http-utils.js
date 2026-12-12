function sendHtml(res, statusCode, html) {
    res.writeHead(statusCode, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
}

function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
}

function parseQuery(url) {
    return Object.fromEntries(url.searchParams);
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        let exceeded = false;
        req.on("data", chunk => {
            if (exceeded) return;
            size += chunk.length;
            if (size > 10 * 1024) {
                exceeded = true;
                chunks.length = 0;
                const error = new Error("Request body too large");
                error.statusCode = 413;
                reject(error);
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => {
            if (!exceeded) resolve(Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString("utf8"))));
        });
        req.on("error", reject);
        req.on("aborted", () => reject(new Error("Request aborted")));
    });
}

module.exports = { sendHtml, sendJson, parseQuery, readBody };
