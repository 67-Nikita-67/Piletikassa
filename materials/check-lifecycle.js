import crypto from "node:crypto";

import * as E from "../security/lifecycle.js";

import * as P from "../security/password.js";

import {
    makeStore
} from "../security/passwordless.js";

import {
    makeClock
} from "./fake-authenticator.js";

import {
    createCheck
} from "./c11-check.js";

const { on, finish } = createCheck();

const OLD = "vana-parool-2026";
const NEW = "uus-parool-2026";

let stored = await P.hash(OLD);

let killed = 0;
let created = 0;

const helpers = {
    findUser: async id =>
        id === "k1"
            ? {
                id,
                passwordHash: stored
            }
            : null,

    checkPassword: P.check,
    hash: P.hash,

    storeHash: async (id, value) => {
        stored = value;
    },

    clearUserSessions: async () => {
        killed++;
        return 3;
    },

    make: async () => {
        created++;
        return "uus-sessioon";
    }
};

const wrong = await E.changePassword(
    {
        userId: "k1",
        oldPassword: "mitte-see",
        newPassword: NEW,
        sessionId: "s1"
    },

    helpers
);

on("Vale vana parool",
    wrong.code, 403);

on("Muudatusi ei ole",
    [killed, created],
    [0, 0]);

const good = await E.changePassword(
    {
        userId: "k1",
        oldPassword: OLD,
        newPassword: NEW,
        sessionId: "s1"
    },

    helpers
);

on("Õige vana parool",
    good.ok, true);

on("Sessioonid kustutatud",
    killed, 1);

on("Uus sessioon",
    [created, good.newSessionId],
    [1, "uus-sessioon"]);

on("Uus parool",
    await P.check(NEW, stored),
    true);

on("Vana parool",
    await P.check(OLD, stored),
    false);

on("Olematu kasutaja",
    (await E.changePassword(
        { userId: "ei-ole" },
        helpers
    )).code,
    404);

console.log("Parooli vahetus:");
console.table({
    wrong,
    good
});

const clock = makeClock(1700000000000);

const reset = E.makeReset({
    now: clock.now,
    makeStore
});

const t1 = reset.ask("k1");

on("Taastamismärgi pikkus",
    t1.length >= 43, true);

on("Taastamine",
    reset.redeem(t1),
    {
        ok: true,
        userId: "k1"
    });

on("Teine kasutamine",
    reset.redeem(t1).ok,
    false);

const t2 = reset.ask("k1");

clock.next(
    E.RESET_LIFETIME_MS + 1000
);

const expired = reset.redeem(t2);

on("Aegunud taastamine",
    expired.reason,
    "expired");

on("10 minutit",
    E.RESET_LIFETIME_MS,
    10 * 60 * 1000);

const t3 = reset.ask("k1");
const t4 = reset.ask("k1");

const revoked = reset.revokeOld("k1");

on("Vanad märgid",
    revoked, 2);

on("Vanad ei tööta",
    [
        reset.redeem(t3).ok,
        reset.redeem(t4).ok
    ],
    [false, false]);

on("Ühtne vastus",
    E.RESET_RESPONSE.startsWith("Kui konto"),
    true);

console.log("Taastamine:");

console.table({
    lifetimeMinutes:
        E.RESET_LIFETIME_MS / 60000,

    expired: expired.reason,
    revoked
});

const previousReset = reset.request("k1");
const currentReset = reset.request("k1");

if (
    reset.redeem(previousReset).ok ||
    !reset.redeem(currentReset).ok
) {
    throw new Error("Vana taastamislink jäi kehtima");
}

const secret = crypto.randomBytes(20);

const NOW = 1700000000000;

const code = E.totp(secret, {
    at: NOW
});

on("Kuuekohaline TOTP",
    /^\d{6}$/.test(code),
    true);

on("Sama ajaaken",
    E.totp(secret, {
        at: NOW + 5000
    }),
    code);

on("Järgmine ajaaken",
    E.totp(secret, {
        at: NOW + 31000
    }) === code,
    false);

on("Teine saladus",
    E.totp(
        crypto.randomBytes(20),
        { at: NOW }
    ) === code,
    false);

const current = E.checkTotp(
    secret,
    code,
    { at: NOW }
);

const previous = E.checkTotp(
    secret,

    E.totp(secret, {
        at: NOW - 30000
    }),

    { at: NOW }
);

const tooOld = E.checkTotp(
    secret,

    E.totp(secret, {
        at: NOW - 60000
    }),

    { at: NOW }
);

on("Õige kood",
    current.ok, true);

on("Eelmine aken",
    previous.ok, true);

on("Liiga vana aken",
    tooOld.ok, false);

let wrongCode = "000000";

while (
    E.checkTotp(
        secret,
        wrongCode,
        { at: NOW }
    ).ok
) {
    wrongCode = String(
        Number(wrongCode) + 1
    ).padStart(6, "0");
}

on("Vale kood",
    E.checkTotp(
        secret,
        wrongCode,
        { at: NOW }
    ).ok,
    false);

const guard = E.makeTotpGuard();

on("Värske kood",
    guard.isUsed("k1", code),
    false);

guard.markUsed("k1", code);

on("Kasutatud kood",
    guard.isUsed("k1", code),
    true);

on("Teine kasutaja",
    guard.isUsed("k2", code),
    false);

console.log("TOTP ajaaknad:");

console.table({
    current: current.ok,
    previous: previous.ok,
    tooOld: tooOld.ok,
    alreadyUsed: guard.isUsed("k1", code)
});

on("Olek serverilt",
    E.STATE_PATH,
    "GET /api/me");

on("Sisse logitud",
    E.redirectTarget({
        signedIn: true,
        triedFrom: "/orders"
    }),
    "/orders");

on("Sisselogimisele suunamine",
    E.redirectTarget({
        signedIn: false,
        triedFrom: "/orders"
    }),
    "/login?next=%2Forders");

on("Absoluutne URL",
    E.isSafePath("https://kuri.ee"),
    false);

on("Kaks kaldkriipsu",
    E.isSafePath("//kuri.ee"),
    false);

on("Tavaline tee",
    E.isSafePath("/orders/42"),
    true);

on("Kurakriips",
    E.isSafePath("/\\kuri.ee"),
    false);

on("Ohtlik tagasitee",
    E.redirectTarget({
        signedIn: true,
        triedFrom: "//kuri.ee"
    }),
    "/");

console.log("Suunamised:");

console.table(
    [
        "/orders/42",
        "https://kuri.ee",
        "//kuri.ee",
        "/\\kuri.ee"
    ].map(path => ({
        path,
        safe: E.isSafePath(path)
    }))
);

const withOrders = E.deletionPlan({
    hasOrders: true
});

const without = E.deletionPlan({
    hasOrders: false
});

on("Sessioonid esimesena",
    withOrders.steps[0]
        .includes("sessioonid"),
    true);

on("Ostudega konto",
    withOrders.canFullyDelete,
    false);

on("Ostude anonümiseerimine",
    withOrders.steps[1]
        .includes("anonümiseeri"),
    true);

on("Ostudeta konto",
    without.canFullyDelete,
    true);

on("Anonümiseerimise plaan",
    withOrders.steps.some(
        step => step.includes("anonümiseeri")
    ),
    true);

on("Ostudeta anonümiseerimist pole",
    without.steps.some(
        step => step.includes("anonümiseeri")
    ),
    false);

console.log("Konto kustutamine:");

console.log(
    "Ostudega:",
    withOrders
);

console.log(
    "Ostudeta:",
    without
);

finish();
