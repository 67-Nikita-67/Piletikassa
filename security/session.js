import crypto from "node:crypto";

import { getDomain } from "tldts";

export const COOKIE_NAME = "__Host-session";

export const LIFETIME = {
    absolute: 12 * 60 * 60 * 1000,
    idle: 30 * 60 * 1000
};

export const SAMESITE = {
    Strict: "Küpsis ainult sama saidi päringutes",
    Lax: "Piiratud saidivälised päringud",
    None: "Lubab saidiväliseid päringuid, nõuab Secure"
};

export function makeId() {
    return crypto.randomBytes(32)
        .toString("base64url");
}

export function isValid(
    session,
    {
        now = Date.now(),
        lastSeen = session?.lastSeen
    } = {}
) {
    if (
        !session ||
        !Number.isFinite(session.expires) ||
        now >= session.expires
    ) {
        return {
            valid: false,
            reason: "absolute"
        };
    }

    if (
        !Number.isFinite(lastSeen) ||
        now - lastSeen >= LIFETIME.idle
    ) {
        return {
            valid: false,
            reason: "idle"
        };
    }

    return { valid: true };
}

export function makeMemoryStore({
    now = Date.now
} = {}) {
    const sessions = new Map();

    return {
        async make(
            userId,

            {
                lifetimeMs = LIFETIME.absolute,
                ip = null,
                role = null
            } = {}
        ) {
            const id = makeId();
            const createdAt = now();

            sessions.set(id, {
                userId,
                role,
                ip,
                createdAt,
                lastSeen: createdAt,

                expires:
                    createdAt + lifetimeMs
            });

            return id;
        },

        async read(id) {
            const session = sessions.get(id);

            if (!session) {
                return null;
            }

            const result = isValid(session, {
                now: now(),
                lastSeen: session.lastSeen
            });

            if (!result.valid) {
                sessions.delete(id);
                return null;
            }

            session.lastSeen = now();

            return { ...session };
        },

        async remove(id) {
            return sessions.delete(id);
        },

        async deleteUser(userId) {
            let removed = 0;

            for (const [id, session] of sessions) {
                if (session.userId === userId) {
                    sessions.delete(id);
                    removed++;
                }
            }

            return removed;
        },

        size() {
            return sessions.size;
        }
    };
}

export function cookieOptions({
    lifetimeMs = LIFETIME.absolute,
    sameSite = "Lax"
} = {}) {
    if (!Object.hasOwn(SAMESITE, sameSite)) {
        throw new TypeError("Vigane SameSite");
    }

    return {
        path: "/",
        httpOnly: true,
        secure: true,
        sameSite,

        maxAge: Math.max(
            0,
            Math.floor(lifetimeMs / 1000)
        )
    };
}

export function cookieLine(
    id,
    options = cookieOptions()
) {
    return [
        COOKIE_NAME + "=" + encodeURIComponent(id),
        "Path=/",
        "Max-Age=" + options.maxAge,
        "SameSite=" + options.sameSite,
        "HttpOnly",
        "Secure"
    ].join("; ");
}

export function clearLine(options = {}) {
    return cookieLine(
        "",

        cookieOptions({
            ...options,
            lifetimeMs: 0
        })
    );
}

function siteOf(value) {
    const url = new URL(value);

    if (
        url.protocol !== "http:" &&
        url.protocol !== "https:"
    ) {
        throw new Error("Vigane URL");
    }

    const hostname = url.hostname;

    const domain = getDomain(hostname, {
        allowPrivateDomains: true
    }) ?? hostname;

    return url.protocol + "//" + domain;
}

export function sameSiteFor(a, b) {
    try {
        return siteOf(a) === siteOf(b);
    } catch {
        return false;
    }
}

export async function bindSignIn(
    store,
    oldId,
    userId,
    options = {}
) {
    if (oldId) {
        await store.remove(oldId);
    }

    return store.make(userId, options);
}
