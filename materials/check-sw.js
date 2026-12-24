
import {
    setupEnv,
    FakeCache,
    FakeResponse
} from "./fake-cache.js";

import { checker } from "./check-util.js";

const env = setupEnv();

const SW = await import("../public/sw.js");

const { on, finish } = checker();

on("kest",
    SW.pick("/index.html"),
    "shell-first");

on("sündmused",
    SW.pick("/api/events?search=x"),
    "network-first");

on("ostud",
    SW.pick("/api/orders"),
    "network-only");

on("piletid",
    SW.pick("/api/tickets/5001"),
    "stale-while-revalidate");

let cache = new FakeCache();
let calls = 0;

const fromNetwork = async () => {
    calls++;

    return new FakeResponse("fromNetwork");
};

let value = await SW.shellFirst("/logo.svg", {
    cache,
    fetchFn: fromNetwork
});

on("esimene võrgust", await value.text(), "fromNetwork");
on("esimene päring", calls, 1);

value = await SW.shellFirst("/logo.svg", {
    cache,
    fetchFn: fromNetwork
});

on("teine vahemälust", await value.text(), "fromNetwork");
on("uut päringut ei olnud", calls, 1);

cache = new FakeCache();

await cache.put("/api/events",
    new FakeResponse("vana", { source: "cache" })
);

value = await SW.networkFirst("/api/events", {
    cache,
    fetchFn: async () => new FakeResponse("värske")
});

on("värske võrgust", await value.text(), "värske");

value = await SW.networkFirst("/api/events", {
    cache,

    fetchFn: async () => {
        throw new TypeError("Failed to fetch");
    }
});

on("võrguta vahemälust", await value.text(), "värske");

let thrown = null;

try {
    await SW.networkFirst("/api/next", {
        cache: new FakeCache(),

        fetchFn: async () => {
            throw new TypeError("Failed to fetch");
        }
    });
} catch (error) {
    thrown = error.constructor.name;
}

on("võrguta ja tühi vahemälu", thrown, "TypeError");

cache = new FakeCache();

await cache.put(
    "/api/tickets/1",
    new FakeResponse("vana")
);

value = await SW.staleWhileRevalidate("/api/tickets/1", {
    cache,
    fetchFn: async () => new FakeResponse("next")
});

on("SWR vana kohe", await value.text(), "vana");

await new Promise(resolve => setTimeout(resolve, 10));

on("SWR uuendas taustal",
    await (await cache.match("/api/tickets/1")).text(),
    "next");

cache = new FakeCache();

value = await SW.staleWhileRevalidate("/api/tickets/2", {
    cache,
    fetchFn: async () => new FakeResponse("first"),
    awaitBackground: true
});

on("SWR tühi vahemälu", await value.text(), "first");

cache = new FakeCache();

await cache.put("/x", new FakeResponse("vana"));

value = await SW.staleWhileRevalidate("/x", {
    cache,

    fetchFn: async () => {
        throw new TypeError("broken");
    },

    awaitBackground: true
});

on("tausta viga ei sega",
    await value.text(),
    "vana");

let promise = null;

await env.self.events.install({
    waitUntil(p) {
        promise = p;
    }
});

await promise;

const shellSize = (
    await env.caches.open("piletikassa-v3")
).size;

on("install laadis kesta", shellSize >= 5, true);
on("skipWaiting", env.self.skipped, true);

await env.caches.open("piletikassa-v1");
await env.caches.open("piletikassa-v2");

console.log("Enne activate:", await env.caches.keys());

await env.self.events.activate({
    waitUntil(p) {
        promise = p;
    }
});

await promise;

on("vanad vahemälud kustutatud",
    await env.caches.keys(),
    ["piletikassa-v3"]);

on("clients claim", env.self.claimed, true);

console.log("Pärast activate:", await env.caches.keys());

console.table({
    shellFiles: shellSize,
    skipWaiting: env.self.skipped,
    clientsClaim: env.self.claimed
});

finish();
