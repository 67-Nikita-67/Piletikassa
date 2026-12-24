
export function waitTime(
    attempt,
    {
        base = 200,
        factor = 2,
        cap = 5000,
        jitter = 0
    } = {}
) {
    const clean = Math.min(
        base * factor ** (attempt - 1),
        cap
    );

    return Math.round(
        clean + (jitter ? Math.random() * jitter : 0)
    );
}

export function serverWait(response) {
    const value = response.headers?.get?.("Retry-After");

    if (!value) {
        return null;
    }

    if (/^\d+$/.test(value)) {
        return Number(value) * 1000;
    }

    const time = Date.parse(value);

    return Number.isNaN(time)
        ? null
        : Math.max(0, time - Date.now());
}
