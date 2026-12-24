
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
