export const ROLES = {
    guest: [],

    user: [
        "event:view",
        "order:create",
        "order:view_own"
    ],

    organizer: [
        "event:view",
        "event:create",
        "event:update_own",
        "event:delete_own",
        "order:view_own"
    ],

    admin: [
        "event:view",
        "event:create",
        "event:update_own",
        "event:update_all",
        "event:delete_own",
        "event:delete_all",
        "order:view_own",
        "order:view_all",
        "user:manage"
    ]
};

export function permissionsOf(role) {
    if (!Object.hasOwn(ROLES, role)) {
        return [];
    }

    return [...ROLES[role]];
}

export function may(user, permission) {
    if (!user) {
        return false;
    }

    return permissionsOf(user.role)
        .includes(permission);
}

export function readCookie(line, name) {
    if (typeof line !== "string") {
        return null;
    }

    for (const part of line.split(";")) {
        const index = part.indexOf("=");

        if (index === -1) {
            continue;
        }

        const key = part.slice(0, index).trim();

        if (key !== name) {
            continue;
        }

        try {
            return decodeURIComponent(
                part.slice(index + 1).trim()
            );
        } catch {
            return null;
        }
    }

    return null;
}

export function makeAuth({
    readSession
}) {
    return async function auth(req, res, next) {
        req.user = null;

        try {
            const id = readCookie(
                req.headers?.cookie,
                "__Host-session"
            );

            if (id) {
                const session =
                    await readSession(id);

                if (session) {
                    req.user = {
                        id: session.userId,
                        role: session.role
                    };
                }
            }
        } catch (error) {
            return next(error);
        }

        return next();
    };
}

export function requireSignIn(req) {
    if (!req.user) {
        return {
            ok: false,
            code: 401,
            err: "Logi sisse"
        };
    }

    return { ok: true };
}

export function requirePermission(
    req,
    permission
) {
    const signedIn = requireSignIn(req);

    if (!signedIn.ok) {
        return signedIn;
    }

    if (!may(req.user, permission)) {
        return {
            ok: false,
            code: 403,
            err: "Ligipääs keelatud"
        };
    }

    return { ok: true };
}

export function mayWithObject(
    user,
    action,
    object
) {
    if (!user) {
        return {
            ok: false,
            code: 401
        };
    }

    if (!object) {
        return {
            ok: false,
            code: 404
        };
    }

    if (may(user, action + "_all")) {
        return {
            ok: true,
            base: "all"
        };
    }

    if (may(user, action + "_own")) {
        if (user.id === object.ownerId) {
            return {
                ok: true,
                base: "owner"
            };
        }

        return {
            ok: false,
            code: 404
        };
    }

    return {
        ok: false,
        code: 403
    };
}

export const PUBLIC = [
    {
        method: "GET",
        pattern: /^\/api\/health$/
    },

    {
        method: "GET",
        pattern: /^\/api\/events$/
    },

    {
        method: "GET",
        pattern: /^\/api\/events\/[A-Za-z0-9_-]+$/
    },

    {
        method: "POST",
        pattern: /^\/api\/login$/
    },

    {
        method: "POST",
        pattern: /^\/api\/register$/
    }
];

export function isPublic(method, path) {
    return PUBLIC.some(item =>
        item.method === method &&
        item.pattern.test(path)
    );
}

export function protectedByDefault(req) {
    if (isPublic(req.method, req.path)) {
        return { ok: true };
    }

    return requireSignIn(req);
}

export const UI_ROLE = {
    purpose:
        "Kasutajakogemuse parandamine",

    not_purpose:
        "Turve: server kontrollib õigusi",

    checkResult:
        "Ligipääsu otsus tehakse serveris"
};
