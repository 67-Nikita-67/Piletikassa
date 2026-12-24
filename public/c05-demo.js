
import {
    createClient,
    readResponse,
    stateFromData,
    errorToState
} from "./request.js";

const client = createClient();

const output = document.querySelector("#result");
const state = document.querySelector("#state");
const rows = document.querySelector("#rows");

let lastQuery = "";
let loadId = 0;
let ticketId = sessionStorage.getItem("c05ticket");

function show(value) {
    output.textContent = JSON.stringify(value, null, 2);
    console.log(value);
}

function button(id, action) {
    document.getElementById(id).addEventListener(
        "click",
        async () => {
            try {
                await action();
            } catch (error) {
                show({
                    name: error.name,
                    message: error.message,
                    kind: error.kind
                });
            }
        }
    );
}

async function load(query) {
    lastQuery = query;
    const id = ++loadId;

    state.dataset.state = "loading";
    state.textContent = "Laadin sündmusi...";
    rows.replaceChildren();

    const start = performance.now();

    let result;
    let status;
    let bytes;
    let kind = null;

    try {
        const response = await fetch("/api/events" + query);
        status = response.status;

        const body = await response.clone().arrayBuffer();
        bytes = body.byteLength;

        result = stateFromData(
            await readResponse(response)
        );
    } catch (error) {
        kind = error.kind || "network";
        result = errorToState(error);
    }

    if (id !== loadId) {
        return;
    }

    state.dataset.state = result.state;

    state.textContent = result.message ||
        (result.state === "data"
            ? "Sündmused laaditud"
            : result.state);

    for (const event of result.rows || []) {
        const li = document.createElement("li");

        li.textContent = event.name;
        rows.append(li);
    }

    show({
        state: result.state,
        status,
        bytes,
        kind,
        milliseconds: Math.round(
            performance.now() - start
        ),
        message: result.message
    });
}

document.querySelectorAll("[data-load]").forEach(button => {
    button.addEventListener("click", () =>
        load(button.dataset.load)
    );
});

button("retryLoad", () => load(lastQuery));

button("dedup", async () => {
    let calls = 0;

    const measured = createClient({
        fetchFn: (...args) => {
            calls++;
            return fetch(...args);
        }
    });

    await Promise.all([
        measured.events(),
        measured.events()
    ]);

    const concurrent = calls;
    calls = 0;

    await measured.events();
    await measured.events();

    const result = {
        concurrentRequests: concurrent,
        sequentialRequests: calls
    };

    show(result);
    console.table(result);
});

button("retryTest", async () => {
    const { requestWithRetry } = await import("./abort.js");

    await fetch("/api/retry/reset");

    const statuses = [];

    for (let i = 0; i < 6; i++) {
        const response = await fetch("/api/events?retry");
        statuses.push(response.status);
    }

    await fetch("/api/retry/reset");

    const result = await requestWithRetry(
        "/api/events?retry"
    );

    show({
        statuses,
        attempts: result.attempts,
        finalStatus: result.response.status
    });
});

button("abortTest", async () => {
    const { requestWithRetry } = await import("./abort.js");

    const results = [];
    const controller = new AbortController();

    setTimeout(() => controller.abort(), 100);

    try {
        await requestWithRetry("/api/events?slow=900", {
            signal: controller.signal,
            attempts: 1
        });
    } catch (error) {
        results.push({
            test: "Abort",
            name: error.name
        });
    }

    try {
        await requestWithRetry("/api/events?slow=900", {
            timeout: 100,
            attempts: 1
        });
    } catch (error) {
        results.push({
            test: "Timeout",
            name: error.name
        });
    }

    show(results);
    console.table(results);
});

button("jitterTest", async () => {
    const { waitTime } = await import("./abort.js");

    const result = [1, 2, 3].map(attempt => ({
        attempt,
        withoutJitter: waitTime(attempt),
        clientA: waitTime(attempt, { jitter: 100 }),
        clientB: waitTime(attempt, { jitter: 100 })
    }));

    show(result);
    console.table(result);
});

button("apiTest", async () => {
    const { makeApi, RENDER_MODES } =
        await import("./api.js");

    const api = makeApi();

    const events = await api.events();

    console.table(events);
    console.log("Renderdusviisid:", RENDER_MODES);

    show({
        events,
        startIsDate: events[0].start instanceof Date,
        firstFree: events[0].free,
        renderModes: RENDER_MODES
    });
});

button("apiErrors", async () => {
    const { makeApi } = await import("./api.js");

    const cases = [
        ["server", () => makeApi({
            fetchFn: url => fetch(url + "?err")
        }).events()],

        ["client", () => makeApi().event(999)],

        ["format", () => makeApi({
            fetchFn: url => fetch(url + "?broken")
        }).events()],

        ["network", () => makeApi({
            fetchFn: () =>
                Promise.reject(new TypeError("Failed to fetch"))
        }).events()],

        ["timeout", () => makeApi({
            timeout: 100,
            fetchFn: (url, options) =>
                fetch(url + "?slow=900", options)
        }).events()],

        ["abort", () => {
            const c = new AbortController();
            c.abort();

            return makeApi().events("", {
                signal: c.signal
            });
        }]
    ];

    const results = [];

    for (const [test, action] of cases) {
        try {
            await action();
        } catch (error) {
            results.push({
                test,
                name: error.name,
                kind: error.kind,
                repeatable: error.repeatable,
                forUser: error.forUser
            });
        }
    }

    show(results);
    console.table(results);
});

button("registerSW", async () => {
    const registration = await navigator.serviceWorker.register(
        "/sw.js",
        { type: "module" }
    );

    await navigator.serviceWorker.ready;

    show({
        registered: true,
        scope: registration.scope,
        controlled: !!navigator.serviceWorker.controller
    });
});

button("offlineEvents", async () => {
    show(await client.events());
});

button("buyDemo", async () => {
    const { makeApi } = await import("./api.js");

    const order = await makeApi().buyTickets(1, 2);

    ticketId = order.id;

    sessionStorage.setItem("c05ticket", String(ticketId));

    const response = await fetch(
        "/api/tickets/" + ticketId
    );

    show(await readResponse(response));
});

button("offlineTicket", async () => {
    if (!ticketId) {
        show("Loo kõigepealt näidispilet.");
        return;
    }

    const response = await fetch(
        "/api/tickets/" + ticketId
    );

    show(await readResponse(response));
});

button("offlineOrders", async () => {
    const response = await fetch("/api/orders");
    show(await readResponse(response));
});
