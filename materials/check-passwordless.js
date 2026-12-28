import * as P from "../security/passwordless.js";

import {
    makeAuthenticator,
    makeClock,
    RP_ID,
    ORIGIN
} from "./fake-authenticator.js";

import {
    createCheck
} from "./c11-check.js";

const { on, finish } = createCheck();

const clock = makeClock(1700000000000);

const store = P.makeStore({
    now: clock.now
});

const { token, hash } = P.makeToken();

on("256-bitine märk",
    /^[A-Za-z0-9_-]{43}$/.test(token),
    true);

on("Räsi ei ole märk",
    hash === token,
    false);

on("Räsi arvutamine",
    P.hashToken(token), hash);

store.save(hash, "mari@piletikassa.ee");

const first = store.redeem(token);
const repeat = store.redeem(token);

on("Õige märk",
    first,
    {
        ok: true,
        email: "mari@piletikassa.ee"
    });

on("Teine kasutamine",
    repeat.reason,
    "already used");

on("Tundmatu märk",
    store.redeem("midagi-muud").reason,
    "unknown");

const second = P.makeToken();

store.save(
    second.hash,
    "jaan@piletikassa.ee"
);

clock.next(P.LIFETIME_MS + 1000);

const expired = store.redeem(second.token);

on("Aegunud märk",
    expired.reason,
    "expired");

on("15 minutit",
    P.LIFETIME_MS,
    15 * 60 * 1000);

const tokens = new Set(
    Array.from(
        { length: 1000 },
        () => P.makeToken().token
    )
);

on("1000 erinevat märki",
    tokens.size, 1000);

on("Ühtne vastus",
    P.SEND_RESPONSE.startsWith("Kui aadress"),
    true);

console.log("Maagiline link:");

console.table({
    unique: tokens.size,

    first: first.ok,

    repeated: repeat.reason,

    expired: expired.reason,

    storedPlainToken: JSON.stringify(
        store.snapshot()
    ).includes(token)
});

const oldLink = store.issue("test@example.ee");
const newLink = store.issue("test@example.ee");

if (
    store.redeem(oldLink).ok ||
    !store.redeem(newLink).ok
) {
    throw new Error("Vana link ei tühistunud");
}

const device = makeAuthenticator();

const v1 = P.makeChallenge();

on("Juhuslik väljakutse",
    P.makeChallenge() === P.makeChallenge(),
    false);

function options(challenge) {
    return {
        expectedChallenge: challenge,
        expectedOrigin: ORIGIN,
        rpId: RP_ID
    };
}

const registration = device.register(v1);

const reg = P.verifyRegistration(
    registration,
    options(v1)
);

on("Registreerimine",
    reg.ok, true);

on("Avalik võti",
    String(reg.publicKey)
        .includes("BEGIN PUBLIC KEY"),
    true);

on("Kasutaja kontrollitud",
    reg.userVerified, true);

on("Vale väljakutse",
    P.verifyRegistration(
        registration,
        options(P.makeChallenge())
    ).err,
    "väljakutse ei klapi");

on("Vale lähtekoht",
    P.verifyRegistration(
        device.register(v1, {
            wrongOrigin:
                "https://piletikassa-ee.com"
        }),

        options(v1)
    ).err,
    "lähtekoht");

on("Vale rpId",
    P.verifyRegistration(
        device.register(v1, {
            wrongRpId: "kuri.ee"
        }),

        options(v1)
    ).err,
    "rpId ei klapi");

on("Kasutaja puudub",
    P.verifyRegistration(
        device.register(v1, {
            up: false
        }),

        options(v1)
    ).err,
    "kasutaja ei olnud kohal");

const storedKey = reg.publicKey;

let storedCounter = reg.counter;

function signOptions(challenge) {
    return {
        ...options(challenge),
        publicKey: storedKey
    };
}

const v2 = P.makeChallenge();

const correct = P.verifySignIn(
    device.signIn(v2),

    {
        ...signOptions(v2),
        storedCounter
    }
);

on("Päris allkiri",
    correct.ok, true);

on("Loendur kasvas",
    correct.counter > storedCounter,
    true);

storedCounter = correct.counter;

const v3 = P.makeChallenge();

const broken = P.verifySignIn(
    device.signIn(v3, {
        breakSignature: true
    }),

    signOptions(v3)
);

on("Rikutud allkiri",
    broken.err,
    "allkiri ei klapi");

const v4 = P.makeChallenge();

const captured = device.signIn(v4);

const replay = P.verifySignIn(
    captured,
    signOptions(P.makeChallenge())
);

on("Kordusmäng",
    replay.err,
    "väljakutse ei klapi");

const anotherDevice = makeAuthenticator();

const v5 = P.makeChallenge();

const another = P.verifySignIn(
    anotherDevice.signIn(v5),
    signOptions(v5)
);

on("Teine seade",
    another.err,
    "allkiri ei klapi");

storedCounter = device.counterState();

const v6 = P.makeChallenge();

const clone = P.verifySignIn(
    device.signIn(v6, {
        dontGrowCounter: true
    }),

    {
        ...signOptions(v6),
        storedCounter
    }
);

on("Klooni loendur",
    clone.err,
    "loendur ei kasvanud — võimalik kloon");

const v7 = P.makeChallenge();

const phishing = P.verifySignIn(
    device.signIn(v7, {
        wrongOrigin: "https://kuri.ee"
    }),

    signOptions(v7)
);

const v8 = P.makeChallenge();

const wrongRp = P.verifySignIn(
    device.signIn(v8, {
        wrongRpId: "kuri.ee"
    }),

    signOptions(v8)
);

console.log("Passkey rünnakud:");

console.table([
    {
        kind: "broken signature",
        result: broken.err
    },

    {
        kind: "wrong origin",
        result: phishing.err
    },

    {
        kind: "wrong rpId",
        result: wrongRp.err
    },

    {
        kind: "other device",
        result: another.err
    },

    {
        kind: "replay",
        result: replay.err
    },

    {
        kind: "clone",
        result: clone.err
    }
]);

if (
    phishing.err !== "lähtekoht" ||
    wrongRp.err !== "rpId ei klapi"
) {
    throw new Error("Passkey kontroll ebaõnnestus");
}

const challenges = P.makeChallengeStore();

const issued = challenges.issue();

if (
    !challenges.consume(issued) ||
    challenges.consume(issued)
) {
    throw new Error("Väljakutse pole ühekordne");
}

const organizer = P.adviseMethod({
    role: "organizer",
    devicesPerUser: 1,
    emailDependencyOk: true
});

const user = P.adviseMethod({
    role: "user",
    devicesPerUser: 1,
    emailDependencyOk: true
});

on("Korraldaja meetod",
    organizer, "passkey");

on("Kasutaja meetod",
    user, "magic_link");

console.log("Meetodi valik:");
console.table({ organizer, user });

finish();
