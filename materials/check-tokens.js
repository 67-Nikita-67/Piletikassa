import crypto from "node:crypto";

import * as M from "../security/tokens.js";

import {
    createCheck
} from "./c11-check.js";

const { on, finish } = createCheck();

const SECRET = crypto.randomBytes(32);

const token = M.sign(
    {
        sub: "k1",
        role: "user"
    },

    SECRET,

    {
        lifetimeS: 900
    }
);

const parts = token.split(".");

on("Kolm osa",
    parts.length, 3);

const [h, b, sig] = parts;

const header = JSON.parse(
    Buffer.from(h, "base64url").toString()
);

const body = JSON.parse(
    Buffer.from(b, "base64url").toString()
);

on("Loetav sisu",
    [body.sub, body.role],
    ["k1", "user"]);

on("Standardväljad",
    [
        typeof body.iss,
        typeof body.exp,
        typeof body.jti
    ],
    ["string", "number", "string"]);

on("Algoritm",
    header.alg, "HS256");

on("Korras märk",
    M.verifyToken(token, SECRET).ok,
    true);

on("Sisu",
    M.verifyToken(token, SECRET)
        .content.sub,
    "k1");

const wrongSecret = M.verifyToken(
    token,
    crypto.randomBytes(32)
);

on("Vale saladus",
    wrongSecret.err, "signature");

const noneHeader = Buffer.from(
    JSON.stringify({
        alg: "none",
        typ: "JWT"
    })
).toString("base64url");

const none = M.verifyToken(
    noneHeader + "." + b + ".",
    SECRET
);

on("Algoritm none",
    none.err, "algorithm");

const changedBody = Buffer.from(
    JSON.stringify({
        ...body,
        role: "admin"
    })
).toString("base64url");

const modified = M.verifyToken(
    h + "." + changedBody + "." + sig,
    SECRET
);

on("Muudetud sisu",
    modified.err, "signature");

console.log("Rünnakute kontroll:");
console.table({
    none,
    modified,
    wrongSecret
});

const old = M.sign(
    { sub: "k1" },
    SECRET,
    { lifetimeS: 1 }
);

on("Aegunud",
    M.verifyToken(old, SECRET, {
        now: body.exp + 3600
    }).err,
    "expired");

on("Vale väljastaja",
    M.verifyToken(token, SECRET, {
        issuer: "teine"
    }).err,
    "issuer");

on("Vigane kuju",
    M.verifyToken("a.b", SECRET).err,
    "format");

on("Vigane base64",
    M.verifyToken("!!!.???.###", SECRET).err,
    "format");

const other = M.verifyToken(token, SECRET);

on("Sõltumatu märk",
    [other.ok, other.content.sub],
    [true, "k1"]);

on("Roll",
    other.content.role,
    "user");

let now = body.iat;

const list = M.makeRevocationList({
    now: () => now
});

list.revoke(body);

on("Tühistatud märk",
    list.isRevoked(body.jti),
    true);

on("Teine märk",
    list.isRevoked("midagi-muud"),
    false);

on("Allkiri endiselt kehtiv",
    M.verifyToken(token, SECRET).ok,
    true);

console.log("Tühistamine:");

console.table({
    signatureValid:
        M.verifyToken(token, SECRET).ok,

    revoked:
        list.isRevoked(body.jti),

    withRevocationCheck:
        M.verifyToken(token, SECRET, {
            revocationList: list
        }).ok
});

now = body.exp + 1;

on("Aegunud kirje eemaldati",
    list.cleanup(), 1);

on("Tühi nimekiri",
    list.size(), 0);

const chain = M.makeRefreshChain();

const a1 = chain.issue();
const a2 = chain.use(a1.token);

on("Uus värskendusmärk",
    a2.ok, true);

on("Sama ahel",
    a2.chainId, a1.chainId);

const repeat = chain.use(a1.token);

on("Korduskasutus",
    repeat.ok, false);

on("Ahel tühistatud",
    repeat.reason.includes("ahel tühistatud"),
    true);

const after = chain.use(a2.token);

on("Uus märk ei tööta",
    after.ok, false);

on("Tundmatu märk",
    chain.use("prügi").reason,
    "unknown");

console.table({
    firstUse: a2.ok,
    repeatedUse: repeat.ok,
    nextAfterRevocation: after.ok
});

console.log(
    "Korduskasutuse põhjus:",
    repeat.reason
);

on("Seitse sammu",
    M.FLOW.length, 7);

on("OpenID",
    M.FLOW[0].includes("openid"),
    true);

on("Parool ei puutu serverit",
    M.FLOW.some(
        item => item.includes("ei puutu")
    ),
    true);

on("Oma sessioon",
    M.FLOW[6].includes("MEIE oma sessioon"),
    true);

const s1 = M.makeState();
const s2 = M.makeState();

on("Juhuslik state",
    s1 === s2, false);

on("State pikkus",
    s1.length >= 40, true);

const pkce = M.makePkce();

on("S256",
    pkce.method, "S256");

on("Erinevad väärtused",
    pkce.verifier === pkce.challenge,
    false);

const rightPkce = M.checkPkce(
    pkce.verifier,
    pkce.challenge
);

const wrongPkce = M.checkPkce(
    M.makePkce().verifier,
    pkce.challenge
);

on("Õige verifier",
    rightPkce, true);

on("Vale verifier",
    wrongPkce, false);

console.log("PKCE:");
console.table({
    rightPkce,
    wrongPkce
});

finish();
