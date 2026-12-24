
import * as K from "../public/abort.js";
import { fakeFetch, FakeResponse } from "./fake-fetch.js";
import { checker } from "./check-util.js";

const { on, finish } = checker();
const now = async () => {};

on("1. katse", K.waitTime(1), 200);
on("2. katse", K.waitTime(2), 400);
on("3. katse", K.waitTime(3), 800);
on("lagi", K.waitTime(9, { cap: 5000 }), 5000);

on("jitter",
    K.waitTime(1, { jitter: 100 }) <= 300,
    true);

function response(status) {
    return new FakeResponse({ status });
}

on("500 korda", K.shouldRetry(response(500), null), true);
on("503 korda", K.shouldRetry(response(503), null), true);
on("429 korda", K.shouldRetry(response(429), null), true);
on("404 ei korda", K.shouldRetry(response(404), null), false);
on("422 ei korda", K.shouldRetry(response(422), null), false);
on("200 ei korda", K.shouldRetry(response(200), null), false);

const networkError = new TypeError("Failed to fetch");

on("network retry",
    K.shouldRetry(null, networkError),
    true);

const abortError = new Error("x");
abortError.name = "AbortError";

on("abort ei korda",
    K.shouldRetry(null, abortError),
    false);

on("POST ei korda",
    K.shouldRetry(response(503), null, "POST"),
    false);

on("PATCH ei korda",
    K.shouldRetry(null, networkError, "PATCH"),
    false);

on("PUT korda",
    K.shouldRetry(response(503), null, "PUT"),
    true);

on("DELETE korda",
    K.shouldRetry(null, networkError, "DELETE"),
    true);

on("Retry-After",
    K.serverWait(new FakeResponse({
        headers: { "Retry-After": "3" }
    })),
    3000);

on("Retry-After puudub",
    K.serverWait(new FakeResponse({})),
    null);

const f1 = fakeFetch([
    { status: 503 },
    { status: 503 },
    { status: 200, body: [] }
]);

const r1 = await K.requestWithRetry("/api/events", {
    fetchFn: f1,
    wait: now
});

on("kolmas katse", r1.response.status, 200);
on("kolm päringut", f1.calls.length, 3);
on("katsete arv", r1.attempts, 3);

const f2 = fakeFetch([{ status: 404 }]);

const r2 = await K.requestWithRetry("/api/events/99", {
    fetchFn: f2,
    wait: now
});

on("404 üks katse", f2.calls.length, 1);
on("404 vastus", r2.response.status, 404);

const f3 = fakeFetch([
    { networkError: true },
    { networkError: true },
    { networkError: true }
]);

let v3 = null;

try {
    await K.requestWithRetry("/x", {
        fetchFn: f3,
        attempts: 3,
        wait: now
    });
} catch (error) {
    v3 = error.constructor.name;
}

on("network viskab", v3, "TypeError");
on("network kolm", f3.calls.length, 3);

const f7 = fakeFetch([
    { status: 503 },
    { status: 201, body: {} }
]);

const r7 = await K.requestWithRetry("/api/orders", {
    fetchFn: f7,
    method: "POST",
    wait: now
});

on("POST üks katse", f7.calls.length, 1);
on("POST 503", r7.response.status, 503);

const f8 = fakeFetch([
    { networkError: true },
    { status: 201, body: {} }
]);

let v8 = null;

try {
    await K.requestWithRetry("/api/orders", {
        fetchFn: f8,
        method: "POST",
        wait: now
    });
} catch (error) {
    v8 = error.constructor.name;
}

on("POST network viskab", v8, "TypeError");
on("POST network üks", f8.calls.length, 1);

const controller = new AbortController();

const f4 = fakeFetch([
    { delay: 30, status: 200 }
]);

setTimeout(() => controller.abort(), 5);

let v4 = null;

try {
    await K.requestWithRetry("/x", {
        fetchFn: f4,
        signal: controller.signal,
        wait: now
    });
} catch (error) {
    v4 = error.name;
}

on("AbortError", v4, "AbortError");
on("abort üks päring", f4.calls.length, 1);

const f5 = fakeFetch([
    { delay: 200, status: 200 }
]);

let v5 = null;

try {
    await K.requestWithRetry("/x", {
        fetchFn: f5,
        timeout: 30,
        attempts: 2,
        wait: now
    });
} catch (error) {
    v5 = error.name;
}

on("TimeoutError", v5, "TimeoutError");
on("timeout kaks päringut", f5.calls.length, 2);

const case2 = new AbortController();

const f6 = fakeFetch([
    { networkError: true },
    { status: 200, body: [] }
]);

case2.abort(new Error("kasutaja lahkus lehelt"));

let v6 = null;

try {
    await K.requestWithRetry("/x", {
        fetchFn: f6,
        signal: case2.signal,
        wait: now
    });
} catch (error) {
    v6 = error.constructor.name;
}

on("katkestatuna üks katse", f6.calls.length, 1);
on("viga tuleb välja", v6 !== null, true);

console.table([
    {
        case: "503, 503, 200",
        calls: f1.calls.length,
        result: r1.response.status
    },
    {
        case: "404",
        calls: f2.calls.length,
        result: r2.response.status
    },
    {
        case: "POST 503",
        calls: f7.calls.length,
        result: r7.response.status
    },
    {
        case: "Network error",
        calls: f3.calls.length,
        result: v3
    },
    {
        case: "Abort",
        calls: f4.calls.length,
        result: v4
    },
    {
        case: "Timeout",
        calls: f5.calls.length,
        result: v5
    }
]);

finish();
