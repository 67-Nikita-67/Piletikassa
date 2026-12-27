
import * as V from "../server/cache.js";

let ok = 0;
const broken = [];

function on(name, actual, expected) {
    if (JSON.stringify(actual) === JSON.stringify(expected)) {
        ok++;
    } else {
        broken.push(
            name + ": sain " +
            JSON.stringify(actual) +
            ", ootasin " +
            JSON.stringify(expected)
        );
    }
}

const s = {
    id: 1,
    name: "Sügiskontsert",
    price: 24
};

on("sama sisu",
    V.stateTag(s),
    V.stateTag({ ...s }));

on("võtmete järjekord",
    V.stateTag({ a: 1, b: 2 }),
    V.stateTag({ b: 2, a: 1 }));

on("eri sisu",
    V.stateTag(s) !== V.stateTag({ ...s, price: 26 }),
    true);

on("jutumärgid",
    /^"[0-9a-f]{16}"$/.test(V.stateTag(s)),
    true);

on("tugev võrdlus",
    V.tagsEqual('W/"a"', '"a"'),
    false);

on("nõrk võrdlus",
    V.tagsEqual('W/"a"', '"a"', { weak: true }),
    true);

on("metamärk",
    V.tagsEqual("*", '"anything"'),
    true);

on("tühi väärtus",
    V.tagsEqual("", '"a"'),
    false);

const tag = V.stateTag(s);

on("ilma If-None-Match",
    V.answerRead({}, s).code,
    200);

on("õige silt",
    V.answerRead({ "if-none-match": tag }, s).code,
    304);

on("304 keha",
    V.answerRead({ "if-none-match": tag }, s).body,
    null);

on("vale silt",
    V.answerRead({ "if-none-match": '"wrong"' }, s).code,
    200);

on("mitu silti",
    V.answerRead({
        "if-none-match": '"x", ' + tag + ', "y"'
    }, s).code,
    304);

const TIME = "2026-09-10T12:00:00.000Z";

const later = new Date(
    Date.parse(TIME) + 60000
).toUTCString();

const earlier = new Date(
    Date.parse(TIME) - 60000
).toUTCString();

on("Last-Modified",
    V.answerRead({}, s, { modified: TIME })
        .headers["Last-Modified"],
    new Date(TIME).toUTCString());

on("Last-Modified puudub",
    V.answerRead({}, s).headers["Last-Modified"],
    undefined);

on("hilisem kuupäev",
    V.answerRead({
        "if-modified-since": later
    }, s, { modified: TIME }).code,
    304);

on("varasem kuupäev",
    V.answerRead({
        "if-modified-since": earlier
    }, s, { modified: TIME }).code,
    200);

on("õige silt võidab",
    V.answerRead({
        "if-none-match": tag,
        "if-modified-since": earlier
    }, s, { modified: TIME }).code,
    304);

on("vale silt võidab",
    V.answerRead({
        "if-none-match": '"wrong"',
        "if-modified-since": later
    }, s, { modified: TIME }).code,
    200);

on("If-Match puudub",
    V.answerWrite({}, s, { price: 26 }).code,
    428);

on("vale If-Match",
    V.answerWrite({
        "if-match": '"old"'
    }, s, { price: 26 }).code,
    412);

const updated = V.answerWrite(
    { "if-match": tag },
    s,
    { price: 26 }
);

on("õige If-Match",
    updated.code,
    200);

on("hind muutus",
    updated.body.price,
    26);

on("ETag muutus",
    updated.headers.ETag !== tag,
    true);

on("nõrk silt kirjutamisel",
    V.answerWrite({
        "if-match": "W/" + tag
    }, s, { price: 26 }).code,
    412);

on("immutable",
    V.cacheHeader("immutable"),
    "public, max-age=31536000, immutable");

on("short",
    V.cacheHeader("short"),
    "public, max-age=60");

on("revalidate",
    V.cacheHeader("revalidate"),
    "no-cache");

on("secret",
    V.cacheHeader("secret"),
    "no-store, private");

let thrown = null;

try {
    V.cacheHeader("bogus");
} catch (error) {
    thrown = error.constructor.name;
}

on("RangeError", thrown, "RangeError");

console.log(
    ok + " kontrolli OK" +
    (broken.length ? ", " + broken.length + " KATKI" : "")
);

broken.forEach(error => console.log("!! " + error));

process.exit(broken.length ? 1 : 0);


