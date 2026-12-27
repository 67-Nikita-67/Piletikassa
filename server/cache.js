
import crypto from "node:crypto";

function normalize(value) {
    if (Array.isArray(value)) {
        return value.map(normalize);
    }

    if (value !== null && typeof value === "object") {
        return Object.fromEntries(
            Object.keys(value)
                .sort()
                .map(key => [key, normalize(value[key])])
        );
    }

    return value;
}

function readHeader(headers, name) {
    const key = Object.keys(headers).find(
        key => key.toLowerCase() === name.toLowerCase()
    );

    return key === undefined
        ? undefined
        : headers[key];
}

function splitTags(value) {
    return String(value)
        .match(/(?:W\/)?"[^"]*"|\*/g) ?? [];
}

export function stateTag(obj) {
    const content = JSON.stringify(normalize(obj));

    const hash = crypto
        .createHash("sha1")
        .update(content)
        .digest("hex")
        .slice(0, 16);

    return '"' + hash + '"';
}

export function tagsEqual(a, b, { weak = false } = {}) {
    if (!a || !b) {
        return false;
    }

    a = String(a).trim();
    b = String(b).trim();

    if (a === "*" || b === "*") {
        return true;
    }

    if (weak) {
        return a.replace(/^W\//, "") ===
               b.replace(/^W\//, "");
    }

    if (a.startsWith("W/") || b.startsWith("W/")) {
        return false;
    }

    return a === b;
}

export function answerRead(
    headers,
    resource,
    { modified } = {}
) {
    const etag = stateTag(resource);

    const responseHeaders = {
        ETag: etag
    };

    if (modified !== undefined) {
        responseHeaders["Last-Modified"] = httpDate(modified);
    }

    const noneMatch = readHeader(headers, "if-none-match");

    const modifiedSince = readHeader(
        headers,
        "if-modified-since"
    );

    let unchanged = false;

    if (noneMatch !== undefined) {
        const tags = splitTags(noneMatch);

        unchanged = tags.some(tag =>
            tagsEqual(tag, etag, { weak: true })
        );
    } else if (
        modified !== undefined &&
        modifiedSince !== undefined
    ) {
        const resourceTime = Math.floor(
            new Date(modified).getTime() / 1000
        );

        const clientTime = Math.floor(
            new Date(modifiedSince).getTime() / 1000
        );

        unchanged =
            Number.isFinite(resourceTime) &&
            Number.isFinite(clientTime) &&
            resourceTime <= clientTime;
    }

    if (unchanged) {
        return {
            code: 304,
            headers: responseHeaders,
            body: null
        };
    }

    return {
        code: 200,
        headers: responseHeaders,
        body: resource
    };
}

export function answerWrite(headers, resource, change) {
    const etag = stateTag(resource);
    const wanted = readHeader(headers, "if-match");

    if (!wanted) {
        return {
            code: 428,
            headers: { ETag: etag },
            body: null
        };
    }

    const matches = splitTags(wanted).some(
        tag => tagsEqual(tag, etag)
    );

    if (!matches) {
        return {
            code: 412,
            headers: { ETag: etag },
            body: null
        };
    }

    const updated = {
        ...resource,
        ...change
    };

    return {
        code: 200,
        headers: {
            ETag: stateTag(updated)
        },
        body: updated
    };
}

export function cacheHeader(kind) {
    const headers = {
        immutable: "public, max-age=31536000, immutable",
        short: "public, max-age=60",
        revalidate: "no-cache",
        secret: "no-store, private"
    };

    if (!Object.hasOwn(headers, kind)) {
        throw new RangeError("Tundmatu laad: " + kind);
    }

    return headers[kind];
}

export function httpDate(time) {
    return new Date(time).toUTCString();
}

export const STRATEGIES = {
    buffer: {
        loses: 'mitte midagi',
        fits: 'tootmises mitte kunagi piiramatult'
    },

    drop_new: {
        loses: 'uued teated',
        fits: 'vanemad teated on tähtsamad'
    },

    drop_old: {
        loses: 'vanad teated',
        fits: 'uuemad teated on tähtsamad'
    },

    last_only: {
        loses: 'vahepealsed seisud',
        fits: 'vabade kohtade arv'
    }
};

export function createStream({
    strategy,
    cap = 3,
    send
}) {
    const queue = [];

    let lost = 0;

    return {
        add(value) {
            if (strategy === 'last_only') {
                lost += queue.length;
                queue.length = 0;

            } else if (
                strategy === 'drop_new' &&
                queue.length >= cap
            ) {
                lost++;
                return;

            } else if (
                strategy === 'drop_old' &&
                queue.length >= cap
            ) {
                queue.shift();
                lost++;
            }

            queue.push(value);
        },

        clear(count = Infinity) {
            let n = 0;

            while (queue.length && n < count) {
                send(queue.shift());
                n++;
            }

            return n;
        },

        pending() {
            return queue.length;
        },

        lost() {
            return lost;
        }
    };
}

export function shouldClose(bufferedAmount) {
    return bufferedAmount > 1024 * 1024;
}

export function createCache({
    ttl = 300000,
    cap = 100,
    clock = Date.now
} = {}) {
    const map = new Map();

    let hits = 0;
    let misses = 0;

    function purge() {
        for (const [key, entry] of map) {
            if (entry.expiresAt <= clock()) {
                map.delete(key);
            }
        }
    }

    return {
        read(key) {
            purge();

            const entry = map.get(key);

            if (!entry) {
                misses++;
                return undefined;
            }

            hits++;

            map.delete(key);
            map.set(key, entry);

            return entry.value;
        },

        write(key, value, tags = []) {
            purge();

            map.delete(key);

            map.set(key, {
                value,
                tags: new Set(tags),
                expiresAt: clock() + ttl
            });

            while (map.size > cap) {
                map.delete(map.keys().next().value);
            }
        },

        evictTag(tag) {
            let n = 0;

            for (const [key, entry] of map) {
                if (entry.tags.has(tag)) {
                    map.delete(key);
                    n++;
                }
            }

            return n;
        },

        size() {
            purge();
            return map.size;
        },

        stats() {
            return { hits, misses };
        }
    };
}

export function mayCache({
    secret = false,
    perUser = false,
    changesOften = false
} = {}) {
    if (secret) {
        return {
            allowed: false,
            reason: 'salajased andmed',
            ttl: 0
        };
    }

    if (perUser) {
        return {
            allowed: false,
            reason: 'Privaatsus: jagatud vahemälus võivad teise kasutaja isikuandmed lekkida; võõras kasutaja näeb privaatseid andmeid',
            ttl: 0
        };
    }

    return {
        allowed: true,
        ttl: changesOften ? 5000 : 300000
    };
}
