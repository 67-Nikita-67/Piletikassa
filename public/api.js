
import { ApiError } from "../materials/api-error.js";
import { readResponse } from "./request.js";
import { timeoutSignal } from "./abort.js";

export { ApiError };

export function toApiError(error) {
    if (error instanceof ApiError) {
        return error;
    }

    let kind = error.kind;

    if (error.name === "AbortError") {
        kind = "abort";
    } else if (error.name === "TimeoutError") {
        kind = "timeout";
    } else if (
        error.badBody ||
        error.name === "SyntaxError"
    ) {
        kind = "format";
    } else if (
        error.status >= 500 ||
        error.status === 429
    ) {
        kind = "server";
    } else if (error.status >= 400) {
        kind = "client";
    } else if (error instanceof TypeError) {
        kind = "network";
    }

    return new ApiError(
        error.message || "Tundmatu viga",
        {
            kind: kind || "unknown",
            status: error.status ?? null,
            reason: error
        }
    );
}

export function toEvent(raw) {
    const free = Math.max(
        0,
        raw.seats - raw.sold
    );

    return {
        ...raw,
        start: new Date(raw.start),
        free,
        soldOut: free === 0
    };
}

export function makeApi({
    baseUrl = "",
    fetchFn = globalThis.fetch,
    timeout = 3000
} = {}) {
    async function request(route, options = {}) {
        const timed = timeoutSignal(
            timeout,
            options.signal
        );

        const headers = {
            Accept: "application/json",
            ...options.headers
        };

        try {
            const response = await fetchFn(
                baseUrl + route,
                {
                    ...options,
                    method: options.method || "GET",
                    headers,
                    signal: timed.signal
                }
            );

            if (timed.signal.aborted) {
                throw timed.signal.reason;
            }

            const data = await readResponse(response);

            if (timed.signal.aborted) {
                throw timed.signal.reason;
            }

            return data;
        } catch (error) {
            if (options.signal?.aborted) {
                throw new ApiError("Katkestatud", {
                    kind: "abort",
                    reason: options.signal.reason
                });
            }

            throw toApiError(
                timed.signal.aborted
                    ? timed.signal.reason
                    : error
            );
        } finally {
            timed.clear();
        }
    }

    return {
        async events(search = "", options = {}) {
            const query = new URLSearchParams();

            if (search) {
                query.set("search", search);
            }

            const suffix = query.size
                ? "?" + query.toString()
                : "";

            const rows = await request(
                "/api/events" + suffix,
                options
            );

            if (!Array.isArray(rows)) {
                throw new ApiError(
                    "Vastus ei ole massiiv",
                    { kind: "format" }
                );
            }

            return rows.map(toEvent);
        },

        async event(id, options = {}) {
            const data = await request(
                "/api/events/" + encodeURIComponent(id),
                options
            );

            return toEvent(data);
        },

        async seatmap(id, options = {}) {
            return request(
                "/api/seatmap/" + encodeURIComponent(id),
                options
            );
        },

        async buyTickets(event, qty, options = {}) {
            return request("/api/orders", {
                ...options,
                method: "POST",
                headers: {
                    ...options.headers,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ event, qty })
            });
        }
    };
}

export const RENDER_MODES = {
    server: {
        roundTrips: 1,
        searchEngine: "Sisu on kohe HTML-is nähtav."
    },

    client: {
        roundTrips: 2,
        searchEngine: "Sisu vajab JavaScripti käivitamist."
    },

    api_spa: {
        roundTrips: 3,
        searchEngine: "Sisu vajab JavaScripti ja API päringut."
    }
};

export function renderMode({ html, jsonRequests }) {
    if (/<article[\s>]/i.test(html)) {
        return "server";
    }

    if (jsonRequests > 0) {
        return "api_spa";
    }

    return "client";
}
