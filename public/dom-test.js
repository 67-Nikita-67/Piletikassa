import { row } from "./row-builder.js";

function createHost() {
    const host = document.createElement("ul");

    host.style.position = "absolute";
    host.style.left = "-10000px";
    host.style.width = "800px";

    document.body.appendChild(host);

    return host;
}

const testEvents = Array.from(
    { length: 2000 },
    (_, i) => ({
        id: i + 1,
        name: `Sündmus ${i + 1}`,
        start: "2027-01-01",
        venue: "Narva",
        free: 10
    })
);

function measure(method) {
    const host = createHost();

    const start = performance.now();

    if (method === "appendChild") {
        for (const event of testEvents) {
            host.appendChild(row(event));
        }
    }

    if (method === "replaceChildren") {
        host.replaceChildren(
            ...testEvents.map(row)
        );
    }

    if (method === "fragment") {
        const fragment =
            document.createDocumentFragment();

        for (const event of testEvents) {
            fragment.appendChild(row(event));
        }

        host.appendChild(fragment);
    }

    host.getBoundingClientRect();

    const end = performance.now();

    host.remove();

    return Number((end - start).toFixed(3));
}

export function testRender() {
    const methods = [
        "appendChild",
        "replaceChildren",
        "fragment"
    ];

    return methods.map(method => ({
        method,
        milliseconds: measure(method)
    }));
}

function collectionTest(live) {
    const host = document.createElement("div");

    document.body.appendChild(host);

    for (let i = 0; i < 10; i++) {
        const item = document.createElement("p");

        item.className = "test-item";
        item.textContent = i + 1;

        host.appendChild(item);
    }

    const items = live
        ? host.getElementsByClassName("test-item")
        : host.querySelectorAll(".test-item");

    let removed = 0;

    for (let i = 0; i < items.length; i++) {
        items[i].remove();

        removed++;
    }

    const remaining = host.children.length;

    host.remove();

    return {
        collection: live ? "live" : "static",
        removed,
        remaining
    };
}

export function testCollections() {
    return [
        collectionTest(true),
        collectionTest(false)
    ];
}