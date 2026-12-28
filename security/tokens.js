import crypto from "node:crypto";

export { sign } from "../materials/token-base.js";

export const ALLOWED_ALG = "HS256";

function decode(value) {
    if (!/^[A-Za-z0-9_-]+$/.test(value)) {
        throw new Error("format");
    }

    const bytes = Buffer.from(value, "base64url");

    if (bytes.toString("base64url") !== value) {
        throw new Error("format");
    }

    const object = JSON.parse(
        bytes.toString("utf8")
    );

    if (
        !object ||
        typeof object !== "object" ||
        Array.isArray(object)
    ) {
        throw new Error("format");
    }

    return object;
}

function fail(err) {
    return { ok: false, err };
}

export function verifyToken(
    token,
    secret,

    {
        now = Math.floor(Date.now() / 1000),
        issuer = "piletikassa",
        revocationList = null
    } = {}
) {
    try {
        const parts = String(token).split(".");

        if (parts.length !== 3) {
            return fail("format");
        }

        const [h, b, signature] = parts;

        const header = decode(h);
        const body = decode(b);

        if (header.alg !== ALLOWED_ALG) {
            return fail("algorithm");
        }

        if (!/^[A-Za-z0-9_-]+$/.test(signature)) {
            return fail("signature");
        }

        const expected = crypto
            .createHmac("sha256", secret)
            .update(h + "." + b)
            .digest();

        const actual = Buffer.from(
            signature,
            "base64url"
        );

        if (
            actual.length !== expected.length ||
            actual.toString("base64url") !== signature ||
            !crypto.timingSafeEqual(actual, expected)
        ) {
            return fail("signature");
        }

        if (body.iss !== issuer) {
            return fail("issuer");
        }

        if (
            !Number.isFinite(body.exp) ||
            now >= body.exp
        ) {
            return fail("expired");
        }

        if (
            body.nbf !== undefined &&
            (
                !Number.isFinite(body.nbf) ||
                now < body.nbf
            )
        ) {
            return fail("not active");
        }

        if (
            revocationList &&
            revocationList.isRevoked(body.jti)
        ) {
            return fail("revoked");
        }

        return {
            ok: true,
            content: body
        };

    } catch {
        return fail("format");
    }
}

export function makeRevocationList({
    now = () => Math.floor(Date.now() / 1000)
} = {}) {
    const items = new Map();

    return {
        revoke(content) {
            items.set(
                content.jti,
                content.exp
            );
        },

        isRevoked(jti) {
            return items.has(jti);
        },

        cleanup() {
            let removed = 0;

            for (const [jti, expires] of items) {
                if (expires <= now()) {
                    items.delete(jti);
                    removed++;
                }
            }

            return removed;
        },

        size() {
            return items.size;
        }
    };
}

export function makeState() {
    return crypto.randomBytes(32)
        .toString("base64url");
}

function tokenHash(token) {
    return crypto.createHash("sha256")
        .update(String(token))
        .digest("hex");
}

export function makeRefreshChain({
    now = Date.now,
    lifetimeMs = 30 * 24 * 60 * 60 * 1000
} = {}) {
    const tokens = new Map();
    const chains = new Map();

    function issueToken(chainId) {
        const token = makeState();

        tokens.set(tokenHash(token), {
            chainId,
            used: false
        });

        return { token, chainId };
    }

    return {
        issue() {
            const chainId = makeState();

            chains.set(chainId, {
                revoked: false,

                expires:
                    now() + lifetimeMs
            });

            return issueToken(chainId);
        },

        use(token) {
            const entry = tokens.get(
                tokenHash(token)
            );

            if (!entry) {
                return {
                    ok: false,
                    reason: "unknown"
                };
            }

            const chain = chains.get(entry.chainId);

            if (
                !chain ||
                chain.revoked ||
                now() >= chain.expires
            ) {
                return {
                    ok: false,
                    reason: "ahel tühistatud või aegunud"
                };
            }

            if (entry.used) {
                chain.revoked = true;

                return {
                    ok: false,
                    reason: "ahel tühistatud: korduskasutus"
                };
            }

            entry.used = true;

            return {
                ok: true,
                ...issueToken(entry.chainId)
            };
        }
    };
}

export function makePkce() {
    const verifier = makeState();

    const challenge = crypto
        .createHash("sha256")
        .update(verifier)
        .digest("base64url");

    return {
        verifier,
        challenge,
        method: "S256"
    };
}

export function checkPkce(verifier, challenge) {
    if (
        typeof verifier !== "string" ||
        !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)
    ) {
        return false;
    }

    const expected = crypto
        .createHash("sha256")
        .update(verifier)
        .digest("base64url");

    const a = Buffer.from(expected);
    const b = Buffer.from(String(challenge));

    return (
        a.length === b.length &&
        crypto.timingSafeEqual(a, b)
    );
}

export const FLOW = [
    "Autoriseerimispäring scope=openid, state ja PKCE",

    "Kasutaja suunatakse identiteedipakkuja juurde",

    "Parool ei puutu meie serverit",

    "Tagasi tuleb autoriseerimiskood",

    "Kontrollime state ja vahetame koodi PKCE abil",

    "Kontrollime ID-märgi allkirja, väljastajat ja nonce'i",

    "Luua tuleb MEIE oma sessioon"
];
