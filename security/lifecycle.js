import crypto from "node:crypto";

import {
    checkPassword as passwordPolicy
} from "./password.js";

import {
    makeToken,
    makeStore as defaultStore
} from "./passwordless.js";

export const RESET_LIFETIME_MS =
    10 * 60 * 1000;

export const RESET_RESPONSE =
    "Kui konto on olemas, saadame taastamislingi.";

export const STATE_PATH = "GET /api/me";

export async function changePassword(
    {
        userId,
        oldPassword,
        newPassword,
        sessionId
    },

    helpers
) {
    const user = await helpers.findUser(userId);

    if (!user) {
        return {
            ok: false,
            code: 404
        };
    }

    const valid = await helpers.checkPassword(
        oldPassword,
        user.passwordHash
    );

    if (!valid) {
        return {
            ok: false,
            code: 403,
            err: "Vale vana parool"
        };
    }

    const policy = passwordPolicy(newPassword);

    if (!policy.ok) {
        return {
            ok: false,
            code: 422,
            errors: policy.errors
        };
    }

    const newHash = await helpers.hash(
        newPassword
    );

    await helpers.storeHash(
        userId,
        newHash
    );

    const removed = await helpers
        .clearUserSessions(userId);

    const newSessionId = await helpers.make(
        userId,

        {
            previousSessionId: sessionId
        }
    );

    return {
        ok: true,
        removed,
        newSessionId
    };
}

export function makeReset({
    now = Date.now,
    makeStore = defaultStore
} = {}) {
    const store = makeStore({
        now,
        lifetimeMs: RESET_LIFETIME_MS
    });

    return {
        // Madala taseme toiming kontrollide jaoks.
        ask(userId) {
            const { token, hash } = makeToken();

            store.save(hash, userId);

            return token;
        },

        // Tavakasutuses tühistab uue päringu
        // tegemine automaatselt vanad lingid.
        request(userId) {
            return store.issue(userId);
        },

        redeem(token) {
            const result = store.redeem(token);

            if (!result.ok) {
                return result;
            }

            return {
                ok: true,
                userId: result.email
            };
        },

        revokeOld(userId) {
            return store.revokeOld(userId);
        }
    };
}

export function totp(
    secret,

    {
        at = Date.now(),
        stepS = 30
    } = {}
) {
    const counter = Math.floor(
        at / (stepS * 1000)
    );

    const buffer = Buffer.alloc(8);

    buffer.writeBigUInt64BE(
        BigInt(counter)
    );

    const digest = crypto
        .createHmac("sha1", secret)
        .update(buffer)
        .digest();

    const offset =
        digest[digest.length - 1] & 15;

    const binary =
        digest.readUInt32BE(offset) &
        0x7fffffff;

    return String(
        binary % 1000000
    ).padStart(6, "0");
}

export function checkTotp(
    secret,
    code,

    {
        at = Date.now(),
        stepS = 30,
        window = 1
    } = {}
) {
    if (!/^\d{6}$/.test(String(code))) {
        return { ok: false };
    }

    const actual = Buffer.from(String(code));

    for (
        let offset = -window;
        offset <= window;
        offset++
    ) {
        const expected = Buffer.from(
            totp(secret, {
                at:
                    at +
                    offset * stepS * 1000,
                stepS
            })
        );

        if (
            crypto.timingSafeEqual(
                actual,
                expected
            )
        ) {
            return {
                ok: true,
                offset
            };
        }
    }

    return { ok: false };
}

export function makeTotpGuard({
    now = Date.now,
    lifetimeMs = 90000
} = {}) {
    const used = new Map();

    function keyOf(userId, code) {
        return JSON.stringify([
            userId,
            code
        ]);
    }

    function cleanup() {
        for (const [key, expires] of used) {
            if (expires <= now()) {
                used.delete(key);
            }
        }
    }

    return {
        isUsed(userId, code) {
            cleanup();

            return used.has(
                keyOf(userId, code)
            );
        },

        markUsed(userId, code) {
            cleanup();

            used.set(
                keyOf(userId, code),
                now() + lifetimeMs
            );
        },

        use(userId, code) {
            cleanup();

            const key = keyOf(userId, code);

            if (used.has(key)) {
                return false;
            }

            used.set(
                key,
                now() + lifetimeMs
            );

            return true;
        }
    };
}

export function isSafePath(path) {
    if (
        typeof path !== "string" ||
        !path.startsWith("/") ||
        path.startsWith("//") ||
        /[\\\u0000-\u001f\u007f]/.test(path)
    ) {
        return false;
    }

    try {
        const decoded = decodeURIComponent(path);

        if (
            decoded.startsWith("//") ||
            /[\\\u0000-\u001f\u007f]/.test(decoded)
        ) {
            return false;
        }

        const base = "https://piletikassa.ee";

        return new URL(path, base).origin === base;

    } catch {
        return false;
    }
}

export function redirectTarget({
    signedIn,
    triedFrom
}) {
    const safe = isSafePath(triedFrom)
        ? triedFrom
        : "/";

    if (signedIn) {
        return safe;
    }

    return "/login?next=" +
        encodeURIComponent(safe);
}

export function deletionPlan({
    hasOrders
}) {
    const steps = [
        "Kustuta kõik sessioonid"
    ];

    if (hasOrders) {
        steps.push(
            "anonümiseeri ostud ja eralda isikuandmed",

            "Kustuta e-post ja muud isikuandmed",

            "Kustuta parool ja autentimisvõtmed",

            "Säilita vajalik isikuta tehinguinfo"
        );
    } else {
        steps.push(
            "Kustuta isikuandmed",

            "Kustuta autentimisandmed",

            "Kustuta konto"
        );
    }

    return {
        canFullyDelete: !hasOrders,
        steps
    };
}
