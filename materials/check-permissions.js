import * as O from "../security/permissions.js";

import {
    createCheck
} from "./c11-check.js";

const { on, finish } = createCheck();

const sessions = new Map([
    [
        "s-mari",
        {
            userId: "k1",
            role: "organizer"
        }
    ],

    [
        "s-jaan",
        {
            userId: "k2",
            role: "organizer"
        }
    ],

    [
        "s-adm",
        {
            userId: "k9",
            role: "admin"
        }
    ]
]);

const auth = O.makeAuth({
    readSession: async id =>
        sessions.get(id) ?? null
});

function request(
    cookie,
    method = "GET",
    path = "/api/orders"
) {
    return {
        method,
        path,

        headers: cookie
            ? {
                cookie:
                    "__Host-session=" + cookie
            }
            : {}
    };
}

const p1 = request("s-mari");
const p2 = request(null);
const p3 = request("ei-ole");

await auth(p1, {}, () => {});
await auth(p2, {}, () => {});
await auth(p3, {}, () => {});

on("Kasutaja lisatud",
    p1.user.id, "k1");

on("Roll lisatud",
    p1.user.role, "organizer");

on("Anonüümne kasutaja",
    p2.user, null);

on("Tundmatu sessioon",
    p3.user, null);

on("Küpsis",
    O.readCookie(
        "other=1; __Host-session=abc; third=2",
        "__Host-session"
    ),
    "abc");

on("Puuduv küpsis",
    O.readCookie("other=1", "__Host-session"),
    null);

on("Küpsiseid ei ole",
    O.readCookie(undefined, "__Host-session"),
    null);

on("401",
    O.requireSignIn(p2).code,
    401);

on("Sisse logitud",
    O.requireSignIn(p1).ok,
    true);

on("403",
    O.requirePermission(p1, "user:manage").code,
    403);

on("Anonüümne õigus",
    O.requirePermission(p2, "event:view").code,
    401);

on("Lubatud õigus",
    O.requirePermission(p1, "event:create").ok,
    true);

on("Tundmatu roll",
    O.permissionsOf("midagi-muud"),
    []);

on("Korraldaja õigused",
    O.may(
        { role: "organizer" },
        "user:manage"
    ),
    false);

on("Admin õigused",
    O.may(
        { role: "admin" },
        "user:manage"
    ),
    true);

on("Oma või kõik",
    [
        O.may(
            { role: "organizer" },
            "event:update_own"
        ),

        O.may(
            { role: "organizer" },
            "event:update_all"
        )
    ],
    [true, false]);

on("Kasutaja ei loo sündmust",
    O.may(
        { role: "user" },
        "event:create"
    ),
    false);

on("Anonüümne ei tohi",
    O.may(null, "event:view"),
    false);

on("Neli rolli",
    Object.keys(O.ROLES).length,
    4);

const mari = {
    id: "k1",
    role: "organizer"
};

const jaan = {
    id: "k2",
    role: "organizer"
};

const admin = {
    id: "k9",
    role: "admin"
};

const mariEvent = {
    id: "s1",
    ownerId: "k1"
};

const jaanEvent = {
    id: "s2",
    ownerId: "k2"
};

const own = O.mayWithObject(
    mari,
    "event:update",
    mariEvent
);

const foreign = O.mayWithObject(
    mari,
    "event:update",
    jaanEvent
);

const adminResult = O.mayWithObject(
    admin,
    "event:update",
    jaanEvent
);

on("Oma sündmus",
    own,
    {
        ok: true,
        base: "owner"
    });

on("Võõras sündmus",
    foreign.ok, false);

on("Võõras objekt 404",
    foreign.code, 404);

on("Rollikontroll üksi",
    O.may(mari, "event:update_own"),
    true);

on("Admin kõik sündmused",
    adminResult,
    {
        ok: true,
        base: "all"
    });

on("Jaani enda sündmus",
    O.mayWithObject(
        jaan,
        "event:update",
        jaanEvent
    ).ok,
    true);

on("Olematu objekt",
    O.mayWithObject(
        mari,
        "event:update",
        null
    ).code,
    404);

on("Anonüümne objekt",
    O.mayWithObject(
        null,
        "event:update",
        mariEvent
    ).code,
    401);

console.log("IDOR kontroll:");

console.table({
    own,
    foreign,
    admin: adminResult
});

console.log(
    "Rollikontroll üksi:",
    O.may(mari, "event:update_own")
);

const publicResult = O.protectedByDefault({
    ...request(null, "GET", "/api/events"),
    user: null
});

on("Avalik marsruut",
    publicResult.ok, true);

on("Avalik sündmus ID järgi",
    O.isPublic("GET", "/api/events/42"),
    true);

on("Vale meetod",
    O.isPublic("DELETE", "/api/events/42"),
    false);

on("Vale tee",
    O.isPublic(
        "GET",
        "/api/events/42/seats"
    ),
    false);

const reports = O.protectedByDefault({
    ...request(null, "GET", "/api/reports"),
    user: null
});

on("Uus marsruut kaitstud",
    reports.code, 401);

on("Sisse logitud kasutaja",
    O.protectedByDefault({
        ...request(null, "GET", "/api/reports"),
        user: mari
    }).ok,
    true);

on("Avalike marsruutide arv",
    O.PUBLIC.length,
    5);

console.log("Vaikimisi keelatud:");

console.table([
    {
        method: "GET",
        path: "/api/events/42",
        public: O.isPublic(
            "GET",
            "/api/events/42"
        )
    },

    {
        method: "DELETE",
        path: "/api/events/42",
        public: O.isPublic(
            "DELETE",
            "/api/events/42"
        )
    },

    {
        method: "GET",
        path: "/api/reports",
        public: O.isPublic(
            "GET",
            "/api/reports"
        )
    }
]);

on("Liides ei ole turve",
    O.UI_ROLE.not_purpose
        .includes("server kontrollib"),
    true);

on("Otsus serveris",
    O.UI_ROLE.checkResult
        .includes("serveris"),
    true);

finish();
