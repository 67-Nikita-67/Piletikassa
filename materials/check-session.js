import * as S from "../security/session.js";

import {
    makeClock
} from "./fake-authenticator.js";

import {
    createCheck
} from "./c11-check.js";

const { on, finish } = createCheck();

const ids = new Set(
    Array.from(
        { length: 2000 },
        () => S.makeId()
    )
);

on("2000 erinevat ID-d",
    ids.size, 2000);

on("ID pikkus",
    S.makeId().length, 43);

on("Base64url",
    /^[A-Za-z0-9_-]+$/.test(S.makeId()),
    true);

console.log("Erinevaid ID-sid:", ids.size);

const clock = makeClock(1700000000000);

const store = S.makeMemoryStore({
    now: clock.now
});

const id1 = await store.make("k1", {
    lifetimeMs: 60000,
    ip: "1.2.3.4"
});

on("Sessioon loetav",
    (await store.read(id1)).userId,
    "k1");

on("Olematu sessioon",
    await store.read("puudub"),
    null);

clock.next(61000);

on("Aegunud sessioon",
    await store.read(id1),
    null);

on("Aegunud eemaldatud",
    store.size(), 0);

const id2 = await store.make("k1");
const id3 = await store.make("k1");
const id4 = await store.make("k2");

const removed = await store.deleteUser("k1");

on("Logi kõikjalt välja",
    removed, 2);

on("Teise kasutaja sessioon",
    (await store.read(id4)).userId,
    "k2");

on("Kustutatud sessioon",
    await store.read(id2),
    null);

on("Teine kustutamine",
    await store.remove(id3),
    false);

const options = S.cookieOptions({
    lifetimeMs: 3600000
});

const line = S.cookieLine("abc", options);

on("HttpOnly",
    line.includes("HttpOnly"),
    true);

on("Secure",
    line.includes("Secure"),
    true);

on("SameSite",
    line.includes("SameSite=Lax"),
    true);

on("Max-Age",
    line.includes("Max-Age=3600"),
    true);

on("Domain puudub",
    line.toLowerCase().includes("domain"),
    false);

on("Host eesliide",
    S.COOKIE_NAME.startsWith("__Host-"),
    true);

on("Path",
    line.includes("Path=/;"),
    true);

const clear = S.clearLine();

on("Kustutamise Max-Age",
    clear.includes("Max-Age=0"),
    true);

on("Samad atribuudid",
    [
        "Path=/",
        "SameSite=Lax",
        "HttpOnly",
        "Secure"
    ].every(item => clear.includes(item)),
    true);

console.log("Küpsis:");
console.log(S.cookieLine("abc"));

console.log("Kustutamine:");
console.log(clear);

const sameLocal = S.sameSiteFor(
    "http://localhost:3000/a",
    "http://localhost:5173/b"
);

const differentHost = S.sameSiteFor(
    "https://piletikassa.ee",
    "https://kuri.ee"
);

const differentScheme = S.sameSiteFor(
    "http://piletikassa.ee",
    "https://piletikassa.ee"
);

on("Localhost",
    sameLocal, true);

on("Eri host",
    differentHost, false);

on("Eri skeem",
    differentScheme, false);

on("SameSite kolm väärtust",
    Object.keys(S.SAMESITE).length,
    3);

on("None nõuab Secure",
    S.SAMESITE.None.includes("Secure"),
    true);

console.table({
    sameLocal,
    differentHost,
    differentScheme
});

const before = await store.make("anon");

const after = await S.bindSignIn(
    store,
    before,
    "k9"
);

on("Uus sessiooni ID",
    after === before, false);

on("Vana ID eemaldatud",
    await store.read(before),
    null);

on("Uue sessiooni omanik",
    (await store.read(after)).userId,
    "k9");

const session = {
    expires: clock.now() + 3600000
};

on("Värske sessioon",
    S.isValid(session, {
        now: clock.now(),
        lastSeen: clock.now()
    }).valid,
    true);

const idle = S.isValid(session, {
    now: clock.now(),
    lastSeen: clock.now() - 31 * 60000
});

on("Tegevusetuse aegumine",
    idle,
    {
        valid: false,
        reason: "idle"
    });

const absolute = S.isValid(
    {
        expires: clock.now() - 1
    },

    {
        now: clock.now(),
        lastSeen: clock.now()
    }
);

on("Absoluutne aegumine",
    absolute.reason,
    "absolute");

on("Kaks aegumist",
    S.LIFETIME.idle < S.LIFETIME.absolute,
    true);

console.log("Sessiooni aegumine:");
console.table({ idle, absolute });

console.table({
    removed,
    absoluteHours:
        S.LIFETIME.absolute / 3600000,
    idleMinutes:
        S.LIFETIME.idle / 60000
});

finish();
