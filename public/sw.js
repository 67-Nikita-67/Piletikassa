
import { shellFirst } from "../materials/shell-first.js";

export { shellFirst };

const CACHE_NAME = "piletikassa-v3";

const SHELL = [
    "/",
    "/c05.html",
    "/c05-demo.js",
    "/request.js",
    "/api.js",
    "/abort.js",
    "/materials/read-response.js",
    "/materials/error-text.js",
    "/materials/api-error.js",
    "/materials/wait-model.js",
    "/materials/shell-first.js"
];

export async function networkFirst(
    request,
    {
        cache,
        fetchFn,
        timeout = 3000
    }
) {
    const controller = new AbortController();

    let timer;

    try {
        const response = await Promise.race([
            fetchFn(request, {
                signal: controller.signal
            }),

            new Promise((resolve, reject) => {
                timer = setTimeout(() => {
                    const error = new DOMException(
                        "Ajalõpp",
                        "TimeoutError"
                    );

                    controller.abort(error);
                    reject(error);
                }, timeout);
            })
        ]);

        if (response.ok) {
            await cache.put(
                request,
                response.clone()
            );

            return response;
        }

        if (response.status >= 500) {
            const cached = await cache.match(request);

            if (cached) {
                return cached;
            }
        }

        return response;
    } catch (error) {
        const cached = await cache.match(request);

        if (cached) {
            return cached;
        }

        throw error;
    } finally {
        clearTimeout(timer);
    }
}

export async function staleWhileRevalidate(
    request,
    {
        cache,
        fetchFn,
        awaitBackground = false,
        onBackground = () => {}
    }
) {
    const cached = await cache.match(request);

    const update = async () => {
        const response = await fetchFn(request);

        if (response.ok) {
            await cache.put(
                request,
                response.clone()
            );
        }

        return response;
    };

    if (cached) {
        const background = update().catch(() => null);

        onBackground(background);

        if (awaitBackground) {
            await background;
        }

        return cached;
    }

    return update();
}

export function pick(url) {
    const path = new URL(
        typeof url === "string" ? url : url.url,
        "http://localhost:3055"
    ).pathname;

    if (path === "/api/orders" ||
        path.startsWith("/api/orders/")) {
        return "network-only";
    }

    if (path.startsWith("/api/tickets/")) {
        return "stale-while-revalidate";
    }

    if (path === "/api/events" ||
        path.startsWith("/api/events/")) {
        return "network-first";
    }

    if (path.startsWith("/api/")) {
        return "network-only";
    }

    return "shell-first";
}

if (typeof self !== "undefined" && self.addEventListener) {
    self.addEventListener("install", event => {
        event.waitUntil((async () => {
            const cache = await caches.open(CACHE_NAME);

            await cache.addAll(SHELL);

            await self.skipWaiting();
        })());
    });

    self.addEventListener("activate", event => {
        event.waitUntil((async () => {
            const names = await caches.keys();

            for (const name of names) {
                if (
                    name.startsWith("piletikassa-") &&
                    name !== CACHE_NAME
                ) {
                    await caches.delete(name);
                }
            }

            await self.clients.claim();
        })());
    });

    self.addEventListener("fetch", event => {
        const request = event.request;
        const url = new URL(request.url);

        if (
            request.method !== "GET" ||
            url.origin !== self.location.origin
        ) {
            return;
        }

        const strategy = pick(request);

        if (strategy === "network-only") {
            return;
        }

        let background = Promise.resolve();

        const result = (async () => {
            const cache = await caches.open(CACHE_NAME);

            const options = {
                cache,
                fetchFn: fetch
            };

            if (strategy === "network-first") {
                return networkFirst(
                    request,
                    options
                );
            }

            if (strategy === "stale-while-revalidate") {
                return staleWhileRevalidate(request, {
                    ...options,
                    onBackground(promise) {
                        background = promise;
                    }
                });
            }

            return shellFirst(request, options);
        })();

        event.respondWith(result);

        event.waitUntil(
            result.then(
                () => background,
                () => undefined
            )
        );
    });
}
