
import * as P from "../public/request.js";
import { fakeFetch, FakeResponse } from "./fake-fetch.js";
import { checker } from "./check-util.js";

const { on, finish } = checker();

on("200 annab keha",
    await P.readResponse(
        new FakeResponse({ status: 200, body: [1, 2] })
    ),
    [1, 2]);

let v = null;

try {
    await P.readResponse(new FakeResponse({
        status: 404,
        body: { err: "Ei ole" }
    }));
} catch (error) {
    v = {
        message: error.message,
        kind: error.kind,
        status: error.status
    };
}

on("404 client", v, {
    message: "Ei ole",
    kind: "client",
    status: 404
});

async function kindOf(options) {
    try {
        await P.readResponse(new FakeResponse(options));
    } catch (error) {
        return error.kind;
    }
}

on("500 server",
    await kindOf({ status: 500, body: { err: "DB" } }),
    "server");

on("429 server",
    await kindOf({ status: 429 }),
    "server");

on("200 katkine JSON",
    await kindOf({ status: 200, text: "{broken" }),
    "format");

on("võrguviga",
    P.errorToState(new TypeError("Failed to fetch")).message,
    "Ühendus puudub. Kontrolli võrku.");

on("serveriviga",
    P.errorToState({ kind: "server" }).state,
    "err");

on("vormingu viga",
    P.errorToState({ kind: "format" }).message,
    "Server saatis vigase vastuse.");

on("data", P.stateFromData([{ id: 1 }]).state, "data");
on("empty", P.stateFromData([]).state, "empty");

on("empty ei ole err",
    P.stateFromData([]).state === "err",
    false);

on("empty message",
    P.stateFromData([]).message,
    "Ükski sündmus ei vasta otsingule.");

on("mitte massiiv",
    P.stateFromData({ a: 1 }).state,
    "err");

async function clientState(plan) {
    return (
        await P.createClient({
            fetchFn: fakeFetch(plan)
        }).events()
    ).state;
}

on("client data",
    await clientState([{ body: [{ id: 1 }] }]),
    "data");

on("client empty",
    await clientState([{ body: [] }]),
    "empty");

on("client server error",
    await clientState([{ status: 500, body: { err: "DB" } }]),
    "err");

on("client network error",
    await clientState([{ networkError: true }]),
    "err");

const f5 = fakeFetch([
    { delay: 40, body: [{ id: 1 }] }
]);

const client = P.createClient({ fetchFn: f5 });

const [a, b] = await Promise.all([
    client.events(),
    client.events()
]);

on("kaks korraga üks päring", f5.calls.length, 1);
on("mõlemad data", [a.state, b.state], ["data", "data"]);
on("järjekord tühi", client.inFlightCount(), 0);

const f6 = fakeFetch([{ body: [] }]);
const client6 = P.createClient({ fetchFn: f6 });

await client6.events();
await client6.events();

on("järjest kaks päringut", f6.calls.length, 2);

console.table({
    concurrentRequests: f5.calls.length,
    sequentialRequests: f6.calls.length
});

finish();
