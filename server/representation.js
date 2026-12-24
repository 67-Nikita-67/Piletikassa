import { matches } from "./mime-match.js";

function specificity(type) {
    if (type === "*/*") {
        return 0;
    }

    if (type.endsWith("/*")) {
        return 1;
    }

    return 2;
}

export function parseAccept(header) {
    if (!header || !header.trim()) {
        return [
            {
                type: "*/*",
                q: 1
            }
        ];
    }

    const values = header.split(",").map(part => {
        const [type, ...parameters] = part
            .trim()
            .split(";");

        let q = 1;

        for (const parameter of parameters) {
            const [key, value] = parameter
                .trim()
                .split("=");

            if (key.toLowerCase() === "q") {
                q = Number(value);

                if (
                    !Number.isFinite(q) ||
                    q < 0 ||
                    q > 1
                ) {
                    q = 0;
                }
            }
        }

        return {
            type: type.trim().toLowerCase(),
            q
        };
    });

    return values.sort(
        (a, b) =>
            b.q - a.q ||
            specificity(b.type) - specificity(a.type)
    );
}

export function pickRepresentation(
    acceptHeader,
    offered
) {
    const accepted = parseAccept(acceptHeader);
    const candidates = [];

    offered.forEach((type, index) => {
        const matching = accepted
            .filter(item => matches(
                item.type,
                type.toLowerCase()
            ))
            .sort(
                (a, b) =>
                    specificity(b.type) -
                    specificity(a.type) ||
                    b.q - a.q
            );

        const best = matching[0];

        if (best && best.q > 0) {
            candidates.push({
                type,
                q: best.q,
                specificity: specificity(best.type),
                acceptIndex: accepted.indexOf(best),
                index
            });
        }
    });

    candidates.sort(
        (a, b) =>
            b.q - a.q ||
            b.specificity - a.specificity ||
            a.acceptIndex - b.acceptIndex ||
            a.index - b.index
    );

    return candidates[0]?.type ?? null;
}

export function representationHeaders(type) {
    return {
        "Content-Type": type + "; charset=utf-8",
        Vary: "Accept"
    };
}

export function rangeHeaders(v) {
    if (v.kind === "whole") {
        return {
            code: 200,
            headers: {
                "Accept-Ranges": "bytes",
                "Content-Length": String(v.length)
            }
        };
    }

    if (v.kind === "partial") {
        return {
            code: 206,
            headers: {
                "Accept-Ranges": "bytes",
                "Content-Range":
                    "bytes " + v.start + "-" +
                    v.end + "/" + v.length,

                "Content-Length":
                    String(v.end - v.start + 1)
            }
        };
    }

    return {
        code: 416,
        headers: {
            "Accept-Ranges": "bytes",
            "Content-Range": "bytes */" + v.length,
            "Content-Length": "0"
        }
    };
}

export function rangeBody(text, v) {
    const buffer = Buffer.from(text, "utf8");

    if (v.kind === "invalid") {
        return Buffer.alloc(0);
    }

    if (v.kind === "whole") {
        return buffer;
    }

    return buffer.subarray(
        v.start,
        v.end + 1
    );
}
