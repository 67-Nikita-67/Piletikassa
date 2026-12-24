
import { readBody } from "../materials/read-response.js";
import { errorToState } from "../materials/error-text.js";

export { errorToState };

export async function readResponse(response) {
    try {
        return await readBody(response);
    } catch (error) {
        if (error.badBody) {
            error.kind = "format";
        } else if (
            error.status >= 500 ||
            error.status === 429
        ) {
            error.kind = "server";
        } else if (error.status >= 400) {
            error.kind = "client";
        } else {
            error.kind = "network";
        }

        throw error;
    }
}

export function stateFromData(rows) {
    if (!Array.isArray(rows)) {
        return errorToState({ kind: "format" });
    }

    if (rows.length === 0) {
        return {
            state: "empty",
            rows,
            message: "Ükski sündmus ei vasta otsingule."
        };
    }

    return {
        state: "data",
        rows
    };
}

export function createClient({
    fetchFn = globalThis.fetch,
    baseUrl = ""
} = {}) {
    const inFlight = new Map();

    function events(query = "") {
        const url = baseUrl + "/api/events" + query;

        if (inFlight.has(url)) {
            return inFlight.get(url);
        }

        const task = Promise.resolve()
            .then(() => fetchFn(url, {
                headers: {
                    Accept: "application/json"
                }
            }))
            .then(readResponse)
            .then(stateFromData)
            .catch(errorToState)
            .finally(() => inFlight.delete(url));

        inFlight.set(url, task);

        return task;
    }

    return {
        events,
        inFlightCount: () => inFlight.size
    };
}
