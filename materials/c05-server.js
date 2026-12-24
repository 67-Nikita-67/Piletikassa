
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

const events = [
    {
        id: 1, name: "Sügiskontsert", venue: "Vanemuine",
        start: "2026-10-04T19:00",
        seats: 420, sold: 118, price: 24
    },
    {
        id: 2, name: "Talveball", venue: "Estonia",
        start: "2026-12-13T20:00",
        seats: 900, sold: 900, price: 45
    },
    {
        id: 3, name: "Improteater", venue: "Von Krahl",
        start: "2026-10-19T21:00",
        seats: 120, sold: 37, price: 15
    },
    {
        id: 4, name: "Lastehommik", venue: "Nukuteater",
        start: "2026-11-01T11:00",
        seats: 200, sold: 0, price: 8
    }
];

const seatmaps = {
    1: {
        rows: 12,
        seatsPerRow: 18,
        sold: ["3-4", "3-5", "7-1"]
    },
    3: {
        rows: 8,
        seatsPerRow: 15,
        sold: ["1-1"]
    }
};

let nextOrderId = 5001;
let retryCounter = 0;
const orders = [];

const wait = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

function send(res, status, data, headers = {}) {
    const body = typeof data === "string"
        ? data
        : JSON.stringify(data, null, 2);

    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(body),
        "Cache-Control": "no-cache",
        ...headers
    });

    res.end(body);
}

const types = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".webmanifest": "application/manifest+json"
};

const helpers = new Set([
    "async-helpers.js",
    "chain-example.js",
    "combinators.js",
    "read-response.js",
    "error-text.js",
    "wait-model.js",
    "api-error.js",
    "shell-first.js"
]);

async function handle(req, res) {
    const url = new URL(req.url, "http://localhost:3055");
    const route = url.pathname;
    const params = url.searchParams;

    if (route.startsWith("/api/")) {
        const slow = Number(params.get("slow") || 0);

        if (slow > 0) {
            await wait(Math.min(slow, 15000));
        }

        if (params.has("err")) {
            return send(res, 500, {
                err: "Andmebaas ei vasta"
            });
        }

        const loss = Number(params.get("loss") || 0);

        if (loss > 0 && Math.random() < loss) {
            return send(res, 503, {
                err: "Teenus ajutiselt hõivatud"
            }, { "Retry-After": "1" });
        }

        if (params.has("retry")) {
            retryCounter++;

            if (retryCounter % 3 !== 0) {
                return send(res, 503, {
                    err: "Proovi uuesti",
                    attempt: retryCounter
                }, { "Retry-After": "1" });
            }
        }

        if (params.has("broken")) {
            return send(res, 200, '{"events": [ KATKINE');
        }

        const empty = params.has("empty");

        if (route === "/api/events") {
            const search = (
                params.get("search") || ""
            ).toLowerCase();

            const rows = empty
                ? []
                : events.filter(event =>
                    event.name.toLowerCase().includes(search)
                );

            return send(res, 200, rows);
        }

        if (route.startsWith("/api/events/")) {
            const id = Number(route.split("/")[3]);
            const event = events.find(x => x.id === id);

            return event
                ? send(res, 200, event)
                : send(res, 404, {
                    err: "Sellist sündmust ei ole",
                    id
                });
        }

        if (route.startsWith("/api/seatmap/")) {
            const id = Number(route.split("/")[3]);
            const map = seatmaps[id];

            return map
                ? send(res, 200, map)
                : send(res, 404, {
                    err: "Saaliplaani ei ole",
                    id
                });
        }

        if (route === "/api/orders" && req.method === "POST") {
            const chunks = [];

            for await (const chunk of req) {
                chunks.push(chunk);
            }

            let data;

            try {
                data = JSON.parse(
                    Buffer.concat(chunks).toString("utf8")
                );
            } catch {
                return send(res, 400, { err: "vigane JSON" });
            }

            if (!data.event || !data.qty) {
                return send(res, 422, {
                    err: "Puuduvad väljad",
                    fields: ["event", "qty"]
                });
            }

            const order = {
                id: nextOrderId++,
                event: data.event,
                qty: data.qty,
                time: new Date().toISOString()
            };

            orders.push(order);

            return send(res, 201, order, {
                Location: "/api/orders/" + order.id
            });
        }

        if (route === "/api/orders") {
            return send(res, 200, empty ? [] : orders);
        }

        if (route.startsWith("/api/tickets/")) {
            const id = Number(route.split("/")[3]);
            const order = orders.find(item => item.id === id);

            return order
                ? send(res, 200, {
                    id: order.id,
                    event: order.event,
                    qty: order.qty,
                    code: "PK-" + order.id
                })
                : send(res, 404, {
                    err: "Sellist piletit ei ole"
                });
        }

        if (route === "/api/retry/status") {
            return send(res, 200, { counter: retryCounter });
        }

        if (route === "/api/retry/reset") {
            retryCounter = 0;
            return send(res, 200, { counter: 0 });
        }

        return send(res, 404, { err: "Ei leitud" });
    }

    if (route === "/favicon.ico") {
        res.writeHead(204);
        return res.end();
    }

    let file;

    if (route.startsWith("/materials/")) {
        const name = route.slice("/materials/".length);

        if (!helpers.has(name)) {
            return send(res, 403, { err: "Ei tohi" });
        }

        file = path.join(ROOT, "materials", name);
    } else {
        const publicRoot = path.resolve(ROOT, "public");
        const name = route === "/"
            ? "c05.html"
            : decodeURIComponent(route.slice(1));

        file = path.resolve(publicRoot, name);

        if (!file.startsWith(publicRoot + path.sep)) {
            return send(res, 403, { err: "Ei tohi" });
        }
    }

    try {
        const content = await fs.readFile(file);

        res.writeHead(200, {
            "Content-Type":
                (types[path.extname(file)] || "application/octet-stream") +
                "; charset=utf-8",

            "Content-Length": content.length,
            "Cache-Control": "no-cache"
        });

        res.end(content);
    } catch {
        return send(res, 404, { err: "Ei leitud" });
    }
}

http.createServer((req, res) => {
    handle(req, res).catch(error => {
        if (!res.headersSent) {
            send(res, 500, { err: error.message });
        } else {
            res.end();
        }
    });
}).listen(3055, "localhost", () => {
    console.log("C05 server: http://localhost:3055");
});
