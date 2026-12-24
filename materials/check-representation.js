import * as E from "../server/representation.js";
import { range } from "../server/range.js";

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

const OFFERED = [
    "application/json",
    "text/csv",
    "text/plain"
];

on("q puudub",
    E.parseAccept("text/csv")[0].q,
    1);

on("q väärtus",
    E.parseAccept("text/csv;q=0.4")[0].q,
    0.4);

on("tühi Accept",
    E.parseAccept("")[0].type,
    "*/*");

on("q järjestus",
    E.parseAccept(
        "text/csv;q=0.2, application/json;q=0.9"
    ).map(x => x.type),
    ["application/json", "text/csv"]);

on("täpsem tüüp",
    E.parseAccept(
        "*/*, text/*, application/json"
    ).map(x => x.type),
    ["application/json", "text/*", "*/*"]);

on("täpne vaste",
    E.pickRepresentation("text/csv", OFFERED),
    "text/csv");

on("kõik tüübid",
    E.pickRepresentation("*/*", OFFERED),
    "application/json");

on("text/*",
    E.pickRepresentation("text/*", OFFERED),
    "text/csv");

on("q otsustab",
    E.pickRepresentation(
        "application/json;q=0.1, text/csv;q=0.9",
        OFFERED
    ),
    "text/csv");

on("q=0 keelab",
    E.pickRepresentation(
        "application/json;q=0, text/csv",
        OFFERED
    ),
    "text/csv");

on("kõik keelatud",
    E.pickRepresentation(
        "application/json;q=0, text/csv;q=0",
        ["application/json", "text/csv"]
    ),
    null);

on("sobimatu tüüp",
    E.pickRepresentation("image/png", OFFERED),
    null);

on("brauseri Accept",
    E.pickRepresentation(
        "text/html,application/xhtml+xml," +
        "application/xml;q=0.9,*/*;q=0.8",
        OFFERED
    ),
    "application/json");

on("Vary päis",
    E.representationHeaders("text/csv").Vary,
    "Accept");

const P = 15499;

on("206 kood",
    E.rangeHeaders(range("bytes=0-49", P)).code,
    206);

on("Content-Range",
    E.rangeHeaders(range("bytes=0-49", P))
        .headers["Content-Range"],
    "bytes 0-49/" + P);

on("Content-Length",
    E.rangeHeaders(range("bytes=0-49", P))
        .headers["Content-Length"],
    "50");

on("416 kood",
    E.rangeHeaders(range("bytes=99999-", P)).code,
    416);

on("terve fail",
    E.rangeHeaders(range(null, P)).code,
    200);

on("416 pikkus",
    E.rangeHeaders(range("bytes=99999-", P))
        .headers["Content-Range"],
    "bytes */" + P);

on("vigane Range",
    E.rangeHeaders(range("bytes=abc", P))
        .headers["Content-Range"],
    "bytes */" + P);

const T = "ab—cd";
const B = Buffer.byteLength(T);

on("lõikamine baitides",
    String(E.rangeBody(T, range("bytes=2-4", B))),
    "—");

on("keha pikkus",
    E.rangeBody(T, range("bytes=-3", B)).length,
    Number(
        E.rangeHeaders(range("bytes=-3", B))
            .headers["Content-Length"]
    ));

on("terve keha",
    E.rangeBody(T, range(undefined, B)).length,
    B);

on("vigane keha",
    E.rangeBody(T, range("bytes=99-", B)).length,
    0);

console.log(
    ok + " kontrolli OK" +
    (broken.length ? ", " + broken.length + " KATKI" : "")
);

broken.forEach(error => console.log("!! " + error));

process.exit(broken.length ? 1 : 0);
