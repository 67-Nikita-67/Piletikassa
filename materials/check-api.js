
import { createHash } from "node:crypto";

import {
    makeApi,
    ApiError,
    toEvent,
    renderMode,
    RENDER_MODES
} from "../public/api.js";

import { fakeFetch } from "./fake-fetch.js";
import { checker } from "./check-util.js";

const { on, finish } = checker();

const RAW = {
    id: 1,
    name: "Sügiskontsert",
    venue: "Vanemuine",
    start: "2026-10-04T19:00",
    seats: 420,
    sold: 118,
    price: 24
};

const s = toEvent(RAW);

on("start on Date", s.start instanceof Date, true);
on("free", s.free, 302);
on("soldOut false", s.soldOut, false);

on("soldOut true",
    toEvent({ ...RAW, sold: 420 }).soldOut,
    true);

const network = new ApiError("x", { kind: "network" });
const server = new ApiError("x", { kind: "server" });

const client = new ApiError("Ei ole", {
    kind: "client",
    status: 404
});

const aborted = new ApiError("x", { kind: "abort" });

on("network repeatable", network.repeatable, true);
on("server repeatable", server.repeatable, true);
on("client ei korda", client.repeatable, false);
on("abort forUser", aborted.forUser, null);
on("client teade", client.forUser, "Ei ole");

on("network teade",
    network.forUser,
    "Ühendus puudub. Kontrolli võrku.");

async function attempt(plan) {
    try {
        await makeApi({
            fetchFn: fakeFetch(plan)
        }).events();

        return null;
    } catch (error) {
        return {
            cls: error.constructor.name,
            kind: error.kind
        };
    }
}

on("500 server",
    await attempt([{ status: 500, body: { err: "DB" } }]),
    { cls: "ApiError", kind: "server" });

on("404 client",
    await attempt([{ status: 404, body: { err: "Ei ole" } }]),
    { cls: "ApiError", kind: "client" });

on("network",
    await attempt([{ networkError: true }]),
    { cls: "ApiError", kind: "network" });

on("format",
    await attempt([{ status: 200, text: "{broken" }]),
    { cls: "ApiError", kind: "format" });

const f = fakeFetch([
    { status: 200, body: [RAW] }
]);

const rows = await makeApi({
    fetchFn: f
}).events("sügis");

on("free teisendatud", rows[0].free, 302);
on("start teisendatud", rows[0].start instanceof Date, true);

on("search URL",
    f.calls[0].url.includes("search=s%C3%BCgis"),
    true);

on("Accept",
    f.calls[0].options.headers.Accept,
    "application/json");

const f2 = fakeFetch([
    { status: 201, body: { id: 5001 } }
]);

const purchase = await makeApi({
    fetchFn: f2
}).buyTickets(3, 2);

on("ostu id", purchase.id, 5001);
on("POST meetod", f2.calls[0].options.method, "POST");

on("POST keha",
    JSON.parse(f2.calls[0].options.body),
    { event: 3, qty: 2 });

on("POST Content-Type",
    f2.calls[0].options.headers["Content-Type"],
    "application/json");

const f3 = fakeFetch([
    { delay: 120, status: 200, body: [] }
]);

let timeoutError = null;

try {
    await makeApi({
        fetchFn: f3,
        timeout: 30
    }).events();
} catch (error) {
    timeoutError = error;
}

on("timeout laad", timeoutError?.kind, "timeout");

on("timeout teade",
    timeoutError?.forUser,
    "Server ei vastanud õigeaegselt.");

on("timeout korratav", timeoutError?.repeatable, true);

const fingerprint = value =>
    createHash("sha256")
        .update(value)
        .digest("hex")
        .slice(0, 12);

const RESPONSES = {
    A: {
        html: '<main id="root"></main><script type="module" src="/app.js"></script>',
        jsonRequests: 1
    },
    B: {
        html: '<main><article><h2>Seanss kell 18</h2><p>Vabu kohti 12</p></article></main>',
        jsonRequests: 0
    },
    C: {
        html: '<main id="content"></main><script src="/view.js"></script>',
        jsonRequests: 0
    }
};

const MODE_FP = {
    A: "97725ec4f5d7",
    B: "51e8e838804d",
    C: "fbdd4244caca"
};

for (const [key, value] of Object.entries(RESPONSES)) {
    const mode = renderMode(value);

    on(
        "renderdusviis " + key,
        fingerprint(key + ":" + mode),
        MODE_FP[key]
    );

    console.log(key, mode, value.jsonRequests);
}

const trips = ["server", "client", "api_spa"]
    .map(mode => RENDER_MODES[mode].roundTrips);

on("täisringide arv",
    fingerprint("roundTrips:" + JSON.stringify(trips)),
    "9d169edaa4b1");

on("otsimootori hind",
    Object.values(RENDER_MODES)
        .every(value => typeof value.searchEngine === "string"),
    true);

console.log("Round trips:", trips);
console.log("Teisendatud sündmus:", s);

finish();
