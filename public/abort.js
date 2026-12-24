
import {
    waitTime,
    serverWait
} from "../materials/wait-model.js";

export { waitTime, serverWait };

export function timeoutSignal(ms, outerSignal) {
    const controller = new AbortController();

    const forwardAbort = () => {
        controller.abort(outerSignal.reason);
    };

    if (outerSignal?.aborted) {
        forwardAbort();
    } else {
        outerSignal?.addEventListener(
            "abort",
            forwardAbort,
            { once: true }
        );
    }

    const timer = setTimeout(() => {
        controller.abort(
            new DOMException(
                "Server ei vastanud õigeaegselt",
                "TimeoutError"
            )
        );
    }, ms);

    function clear() {
        clearTimeout(timer);

        outerSignal?.removeEventListener(
            "abort",
            forwardAbort
        );
    }

    return {
        signal: controller.signal,
        clear
    };
}

export function shouldRetry(
    response,
    error,
    method = "GET"
) {
    const allowed = [
        "GET",
        "HEAD",
        "OPTIONS",
        "PUT",
        "DELETE"
    ];

    if (!allowed.includes(method.toUpperCase())) {
        return false;
    }

    if (error?.name === "AbortError") {
        return false;
    }

    if (error) {
        return error instanceof TypeError ||
               error.name === "TimeoutError";
    }

    return response?.status === 429 ||
        (response?.status >= 500 && response?.status <= 599);
}

function sleep(ms) {
    return new Promise(resolve =>
        setTimeout(resolve, ms)
    );
}

async function pause(ms, wait, signal) {
    if (!signal) {
        return wait(ms);
    }

    signal.throwIfAborted();

    let listener;

    try {
        await Promise.race([
            wait(ms),
            new Promise((resolve, reject) => {
                listener = () => reject(signal.reason);

                signal.addEventListener(
                    "abort",
                    listener,
                    { once: true }
                );

                if (signal.aborted) {
                    listener();
                }
            })
        ]);
    } finally {
        if (listener) {
            signal.removeEventListener("abort", listener);
        }
    }
}

export async function requestWithRetry(
    url,
    {
        fetchFn = globalThis.fetch,
        method = "GET",
        timeout = 3000,
        attempts = 3,
        signal,
        wait = sleep,
        base = 200,
        factor = 2,
        cap = 5000,
        jitter = 100,
        ...options
    } = {}
) {
    if (attempts < 1) {
        throw new RangeError("Vähemalt üks katse on vajalik");
    }

    for (let attempt = 1; attempt <= attempts; attempt++) {
        const timed = timeoutSignal(timeout, signal);

        let response;
        let error = null;

        try {
            response = await fetchFn(url, {
                ...options,
                method,
                signal: timed.signal
            });

            if (timed.signal.aborted) {
                throw timed.signal.reason;
            }
        } catch (caught) {
            error = timed.signal.aborted
                ? timed.signal.reason
                : caught;
        } finally {
            timed.clear();
        }

        if (signal?.aborted) {
            throw signal.reason;
        }

        if (
            attempt === attempts ||
            !shouldRetry(response, error, method)
        ) {
            if (error) {
                throw error;
            }

            return {
                response,
                attempts: attempt
            };
        }

        const delay = serverWaitIfPresent(response) ??
            waitTime(attempt, {
                base,
                factor,
                cap,
                jitter
            });

        if (response?.body?.cancel) {
            await response.body.cancel().catch(() => {});
        }

        await pause(delay, wait, signal);
    }
}

function serverWaitIfPresent(response) {
    return response ? serverWait(response) : null;
}
