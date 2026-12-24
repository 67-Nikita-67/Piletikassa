
import {
    delayedValue,
    delayedError
} from "./async-helpers.js";

export async function sequential(delays) {
    const rows = [];

    for (const ms of delays) {
        rows.push(await delayedValue(ms, ms));
    }

    return rows;
}

export function parallel(delays) {
    return Promise.all(
        delays.map(ms => delayedValue(ms, ms))
    );
}

export async function settleAll(promises) {
    const all = await Promise.allSettled(promises);

    return {
        fulfilled: all
            .filter(x => x.status === "fulfilled")
            .map(x => x.value),

        rejected: all
            .filter(x => x.status === "rejected")
            .map(x => x.reason.message)
    };
}

export function withTimeout(promise, ms) {
    return Promise.race([
        promise,
        delayedError("Ajalõpp " + ms + " ms", ms)
    ]);
}
