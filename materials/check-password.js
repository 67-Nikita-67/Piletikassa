import * as P from "../security/password.js";

import bcrypt from "bcryptjs";

import {
    createCheck,
    median
} from "./c11-check.js";

const { on, finish } = createCheck();

const PASSWORD = "Piletikassa-2026-pikk";

const r1 = await P.hash(PASSWORD);
const r2 = await P.hash(PASSWORD);

on("Erinevad soolad",
    r1 === r2, false);

on("Seaded räsi sees",
    r1.startsWith(
        "scrypt$" + P.DEFAULTS.N + "$"
    ),
    true);

on("Õige parool",
    await P.check(PASSWORD, r1),
    true);

on("Vale parool",
    await P.check(PASSWORD + "x", r1),
    false);

on("Teine sool",
    await P.check(PASSWORD, r2),
    true);

on("Rikutud räsi",
    await P.check(PASSWORD, "prügi"),
    false);

on("Tundmatu algoritm",
    await P.check(PASSWORD, "md5$1$2$3$4$5"),
    false);

on("Unicode",
    await P.check(
        "pärn".normalize("NFC"),
        await P.hash("pärn".normalize("NFD"))
    ),
    true);

console.log("Sama parooli kaks räsi:");
console.log(r1);
console.log(r2);

const target = 250;

const calibration = await P.calibrate(target);

console.log("Scrypt kalibreerimine:");
console.table(calibration.attempts);

console.log(
    "Soovitus N=2^" +
    calibration.cost +
    ", " +
    calibration.ms +
    " ms"
);

const next = calibration.attempts.find(
    item => item.cost === calibration.cost + 1
);

on("Sobiv töömahutegur",
    calibration.ms <= target &&
    (!next || next.ms > target),
    true);

on("Töömaht kasvab",
    calibration.attempts.every(
        (item, i) => i === 0 ||
            item.ms >= calibration.attempts[i - 1].ms
    ),
    true);

const benchmark = calibration.attempts
    .filter(item => item.cost >= 14)
    .map(item => ({
        algorithm: "scrypt",
        cost: item.cost,
        ms: item.ms
    }));

for (const cost of [10, 12]) {
    const ms = await median(
        () => bcrypt.hash(PASSWORD, cost),
        3
    );

    benchmark.push({
        algorithm: "bcryptjs",
        cost,
        ms: Math.round(ms)
    });
}

console.log("Algoritmide mõõtmine:");
console.table(benchmark);

const users = new Map([
    [
        "mari@piletikassa.ee",
        {
            id: "k1",
            role: "user",
            passwordHash: r1
        }
    ]
]);

const findUser = async email =>
    users.get(email) ?? null;

const known = "mari@piletikassa.ee";
const unknown = "ei-ole@piletikassa.ee";

const measure = (method, email) => median(
    () => method(
        {
            email,
            password: "vale-parool-siin"
        },
        { findUser }
    )
);

const exists = await measure(
    P.signIn,
    known
);

const missing = await measure(
    P.signIn,
    unknown
);

const ratio = Math.max(exists, missing) /
    Math.max(1, Math.min(exists, missing));

console.log("Ajaleke:");

console.table([
    {
        kind: "signIn",
        existing: exists.toFixed(2),
        missing: missing.toFixed(2),
        ratio: ratio.toFixed(2)
    }
]);

on("Ajaleke väike",
    ratio < 1.5, true);

const badKnown = await P.signIn(
    { email: known, password: "x" },
    { findUser }
);

const badUnknown = await P.signIn(
    { email: unknown, password: "x" },
    { findUser }
);

on("Sama veateade",
    badKnown.err, badUnknown.err);

on("Ühtne vastus",
    P.SAME_ERROR.includes("või"), true);

const inside = await P.signIn(
    {
        email: "  MARI@Piletikassa.EE ",
        password: PASSWORD
    },
    { findUser }
);

on("E-posti normaliseerimine",
    inside.ok, true);

const naiveExists = await measure(
    P.signInNaive,
    known
);

const naiveMissing = await measure(
    P.signInNaive,
    unknown
);

console.table([
    {
        kind: "signInNaive",
        existing: naiveExists.toFixed(2),
        missing: naiveMissing.toFixed(4)
    }
]);

on("Naiivne ajaleke",
    naiveMissing < missing / 5,
    true);

on("Naiivne veateade",
    (await P.signInNaive(
        { email: unknown, password: "x" },
        { findUser }
    )).err,
    P.SAME_ERROR);

on("Kasutaja ja roll",
    [inside.userId, inside.role],
    ["k1", "user"]);

on("Lühike parool",
    P.checkPassword("short").ok,
    false);

on("15 märki",
    P.checkPassword("viisteist märki").ok,
    true);

on("14 märki",
    P.checkPassword("neliteist märk").ok,
    false);

on("Liiga pikk",
    P.checkPassword("x".repeat(200)).ok,
    false);

const leaked = P.checkPassword(
    "Parool1234567890",

    {
        denied: ["parool1234567890"]
    }
);

on("Lekkinud parool",
    leaked.ok, false);

on("Põhjendus",
    leaked.errors[0].includes("lekkinud"),
    true);

const old = await P.hash(PASSWORD, {
    N: 2 ** 12
});

on("Vana räsi vajab uuendamist",
    P.needsRehash(old), true);

on("Uus räsi ei vaja",
    P.needsRehash(r1), false);

on("Vana räsi töötab",
    await P.check(PASSWORD, old), true);

on("Tundmatu vorming",
    P.needsRehash("midagi muud"), true);

finish();
