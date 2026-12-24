
import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs/promises";

let nextOrderId = 1001;
const orders = [];

const events = [
    {
        id: 1,
        name: "Sügiskontsert",
        venue: "Vanemuine",
        start: "2026-10-04T19:00",
        seats: 420,
        sold: 118,
        price: 24
    },
    {
        id: 2,
        name: "Talveball",
        venue: "Estonia",
        start: "2026-12-13T20:00",
        seats: 900,
        sold: 900,
        price: 45
    },
    {
        id: 3,
        name: "Improteater",
        venue: "Von Krahl",
        start: "2026-10-19T21:00",
        seats: 120,
        sold: 37,
        price: 15
    },
    {
        id: 4,
        name: "Lastehommik",
        venue: "Nukuteater",
        start: "2026-11-01T11:00",
        seats: 200,
        sold: 0,
        price: 8
    }
];

const versions = new Map(
    events.map(event => [event.id, 1])
);

function tag(content) {
    return '"' + crypto
        .createHash("sha1")
        .update(content)
        .digest("hex")
        .slice(0, 16) + '"';
}

async function readBody(req) {
    const chunks = [];

    for await (const chunk of req) {
        chunks.push(chunk);
    }

    return Buffer.concat(chunks).toString("utf8");
}

function send(res, code, content = "", headers = {}) {
    res.writeHead(code, {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Length": Buffer.byteLength(content),
        ...headers
    });

    res.end(content);
}

function json(res, code, data, headers = {}) {
    return send(
        res,
        code,
        JSON.stringify(data, null, 2),
        {
            "Content-Type": "application/json; charset=utf-8",
            ...headers
        }
    );
}

function notModified(res, headers) {
    res.writeHead(304, headers);
    res.end();
}

const REPORT = events.map(event => ({
    id: event.id,
    name: event.name,
    sold: event.sold,
    seats: event.seats,
    revenue: Math.round(event.sold * event.price * 100) / 100
}));

const BIG = Buffer.from(
    Array.from(
        { length: 500 },
        (_, i) =>
            "rida " +
            String(i + 1).padStart(4, "0") +
            " — piletikassa logi"
    ).join("\n"),
    "utf8"
);

async function handle(req, res) {
    const url = new URL(
        req.url,
        "http://localhost:" + req.socket.localPort
    );

    const path = url.pathname;
    const method = req.method;

    if (path === "/api/mirror") {
        const body = await readBody(req);
        const type = req.headers["content-type"] ?? "";

        let parsed = body;

        if (type.startsWith("application/json") && body) {
            try {
                parsed = JSON.parse(body);
            } catch {
                parsed = "(vigane JSON) " + body;
            }
        } else if (
            type.startsWith("application/x-www-form-urlencoded")
        ) {
            parsed = Object.fromEntries(new URLSearchParams(body));
        } else if (type.startsWith("multipart/")) {
            parsed = body.split("\r\n");
        }

        return json(res, 200, {
            method,
            path,
            query: Object.fromEntries(url.searchParams),
            version: "HTTP/" + req.httpVersion,
            headers: req.headers,
            body_type: type || "(puudub)",
            body_bytes: Buffer.byteLength(body),
            body: parsed || "(tühi)"
        });
    }

    if (path.startsWith("/api/status/")) {
        const code = Number(path.split("/").pop());
        const headers = {};

        if (!Number.isInteger(code) || code < 200 || code > 599) {
            return send(res, 400, "Vigane olekukood");
        }

        if (code >= 300 && code < 400) {
            headers.Location = "/api/events";
        }

        if (code === 401) {
            headers["WWW-Authenticate"] =
                'Bearer realm="piletikassa"';
        }

        if (code === 405) {
            headers.Allow = "GET, HEAD, OPTIONS";
        }

        if (code === 429) {
            headers["Retry-After"] = "5";
        }

        return send(
            res,
            code,
            "Server vastas koodiga " + code + ".",
            headers
        );
    }

    if (path === "/api/events") {
        if (method !== "GET" && method !== "HEAD") {
            return send(res, 405, "Nimekirja ei saa muuta.", {
                Allow: "GET, HEAD"
            });
        }

        const etag = tag(
            JSON.stringify(
                events.map(event => [
                    event.id,
                    versions.get(event.id)
                ])
            )
        );

        const headers = {
            ETag: etag,
            "Cache-Control": "no-cache"
        };

        if (req.headers["if-none-match"] === etag) {
            return notModified(res, headers);
        }

        return json(res, 200, events, headers);
    }

    if (path.startsWith("/api/events/")) {
        const id = Number(path.split("/").pop());
        const event = events.find(item => item.id === id);

        if (!event) {
            return json(res, 404, {
                error: "Sündmust ei leitud"
            });
        }

        const etag = tag(id + ":" + versions.get(id));

        if (method === "GET" || method === "HEAD") {
            if (req.headers["if-none-match"] === etag) {
                return notModified(res, { ETag: etag });
            }

            return json(res, 200, event, { ETag: etag });
        }

        if (method === "PUT" || method === "PATCH") {
            const wanted = req.headers["if-match"];

            if (!wanted) {
                return json(res, 428, {
                    error: "If-Match on kohustuslik",
                    tag: etag
                });
            }

            if (wanted !== etag) {
                return json(res, 412, {
                    error: "Sündmust on vahepeal muudetud",
                    your_tag: wanted,
                    current_tag: etag
                });
            }

            let change;

            try {
                change = JSON.parse(await readBody(req));
            } catch {
                return json(res, 400, {
                    error: "Vigane JSON"
                });
            }

            if (versions.get(id) === undefined ||
                tag(id + ":" + versions.get(id)) !== wanted) {
                return json(res, 412, {
                    error: "Sündmust on vahepeal muudetud"
                });
            }

            if (change.price !== undefined) {
                event.price = Number(change.price);
            }

            if (change.name !== undefined) {
                event.name = String(change.name);
            }

            versions.set(id, versions.get(id) + 1);

            return json(res, 200, event, {
                ETag: tag(id + ":" + versions.get(id))
            });
        }

        return send(res, 405, "Meetod ei ole lubatud", {
            Allow: "GET, HEAD, PUT, PATCH"
        });
    }

    if (path === "/api/orders") {
        if (method === "GET") {
            return json(res, 200, orders);
        }

        if (method !== "POST") {
            return send(res, 405, "Meetod ei ole lubatud", {
                Allow: "GET, POST"
            });
        }

        const body = await readBody(req);
        const fullType = req.headers["content-type"] ?? "";
        const type = fullType.split(";")[0];

        let data;

        if (type === "application/json") {
            try {
                data = JSON.parse(body);
            } catch {
                return json(res, 400, {
                    error: "Vigane JSON"
                });
            }
        } else if (
            type === "application/x-www-form-urlencoded"
        ) {
            data = Object.fromEntries(new URLSearchParams(body));
        } else if (type === "multipart/form-data") {
            data = {};

            const boundary = fullType
                .match(/boundary="?([^";]+)"?/)?.[1];

            if (!boundary) {
                return json(res, 400, {
                    error: "Boundary puudub"
                });
            }

            for (const part of body.split("--" + boundary)) {
                const match = part.match(
                    /name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n$/
                );

                if (match) {
                    data[match[1]] = match[2];
                }
            }
        } else {
            return json(res, 415, {
                error: "Toetamata Content-Type",
                received: type || "(puudub)"
            });
        }

        const order = {
            id: nextOrderId++,
            event: Number(data.event),
            qty: Number(data.qty),
            buyer: String(data.buyer ?? ""),
            format: type
        };

        orders.push(order);

        return json(res, 201, order, {
            Location: "/api/orders/" + order.id
        });
    }

    if (path.startsWith("/api/orders/") && method === "GET") {
        const id = Number(path.split("/").pop());
        const order = orders.find(item => item.id === id);

        return order
            ? json(res, 200, order)
            : json(res, 404, { error: "Ostu ei leitud" });
    }

    if (path === "/api/cookie") {
        const headers = {};

        if (
            url.searchParams.has("allowed") &&
            ["http://localhost:3004", "http://localhost:3005"]
                .includes(req.headers.origin)
        ) {
            headers["Access-Control-Allow-Origin"] =
                req.headers.origin;

            headers["Access-Control-Allow-Credentials"] =
                "true";

            headers.Vary = "Origin";
        }

        if (url.searchParams.has("set")) {
            headers["Set-Cookie"] = [
                "simple=1; Path=/",
                "httponly=2; Path=/; HttpOnly",
                "short=3; Path=/; Max-Age=10",
                "same_site=4; Path=/; SameSite=Strict",
                "cross_site=5; Path=/; SameSite=None; Secure"
            ];

            return send(res, 200, "Viis küpsist seatud.", headers);
        }

        return json(res, 200, {
            cookie_header:
                req.headers.cookie ??
                "(brauser ei saatnud ühtki küpsist)"
        }, headers);
    }

    if (path === "/api/cors") {
        const allowed = url.searchParams.has("allowed");
        const headers = {};

        if (allowed) {
            headers["Access-Control-Allow-Origin"] =
                req.headers.origin ?? "*";

            headers["Access-Control-Allow-Methods"] =
                "GET, POST, PUT, OPTIONS";

            headers["Access-Control-Allow-Headers"] =
                "Content-Type, Ticket-Id";

            headers["Access-Control-Max-Age"] = "60";
        }

        if (method === "OPTIONS") {
            res.writeHead(allowed ? 204 : 403, headers);
            return res.end();
        }

        return json(res, 200, {
            allowed,
            origin: req.headers.origin ?? "(sama päritolu)"
        }, headers);
    }

    if (path === "/api/cache") {
        const kind = url.searchParams.get("kind") ?? "none";

        const headers = {
            "X-Time": new Date().toISOString()
        };

        const values = {
            short: "max-age=10",
            long: "max-age=31536000, immutable",
            nostore: "no-store",
            revalidate: "no-cache"
        };

        if (Object.hasOwn(values, kind)) {
            headers["Cache-Control"] = values[kind];
        }

        return send(
            res,
            200,
            "kind=" + kind + " aeg=" + headers["X-Time"],
            headers
        );
    }

    if (path === "/api/report") {
        const accept = req.headers.accept ?? "*/*";

        if (accept.includes("text/csv")) {
            const lines = ["id,name,sold,seats,revenue"];

            for (const row of REPORT) {
                lines.push([
                    row.id,
                    row.name,
                    row.sold,
                    row.seats,
                    row.revenue
                ].join(","));
            }

            return send(res, 200, lines.join("\n"), {
                "Content-Type": "text/csv; charset=utf-8",
                Vary: "Accept"
            });
        }

        if (
            accept.includes("application/json") ||
            accept.includes("*/*")
        ) {
            return json(res, 200, REPORT, {
                Vary: "Accept"
            });
        }

        return send(res, 406, "Ei oska soovitud tüüpi anda.");
    }

    if (path === "/api/log") {
        const range = req.headers.range;

        if (!range) {
            return send(res, 200, BIG, {
                "Accept-Ranges": "bytes"
            });
        }

        const match = /^bytes=(\d*)-(\d*)$/.exec(range);

        function invalid() {
            return send(res, 416, "Vigane Range", {
                "Content-Range": "bytes */" + BIG.length
            });
        }

        if (!match || (!match[1] && !match[2])) {
            return invalid();
        }

        let start;
        let end;

        if (!match[1]) {
            start = Math.max(0, BIG.length - Number(match[2]));
            end = BIG.length - 1;
        } else {
            start = Number(match[1]);

            end = Math.min(
                match[2] ? Number(match[2]) : BIG.length - 1,
                BIG.length - 1
            );
        }

        if (start >= BIG.length || start > end) {
            return invalid();
        }

        return send(res, 206, BIG.subarray(start, end + 1), {
            "Content-Range":
                "bytes " + start + "-" + end + "/" + BIG.length,

            "Accept-Ranges": "bytes"
        });
    }

    if (path === "/" || path === "/index.html") {
        const content = await fs.readFile(
            new URL("./public/index.html", import.meta.url)
        );

        return send(res, 200, content, {
            "Content-Type": "text/html; charset=utf-8"
        });
    }

    if (path === "/favicon.ico") {
        res.writeHead(204);
        return res.end();
    }

    return send(res, 404, "Ei leitud");
}

for (const port of [3004, 3005]) {
    http.createServer((req, res) => {
        handle(req, res).catch(error => {
            if (!res.headersSent) {
                send(res, 500, "Serveri viga: " + error.message);
            } else {
                res.end();
            }
        });
    }).listen(port, "localhost", () => {
        console.log("Server: http://localhost:" + port);
    });
}
