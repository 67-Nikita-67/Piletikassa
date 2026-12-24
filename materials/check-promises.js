
import * as L from "../public/promises.js";
import { checker } from "./check-util.js";

const { on, finish } = checker();

const t0 = Date.now();

await L.wait(60);

on("wait(60)", Date.now() - t0 >= 55, true);
on("delayedValue", await L.delayedValue("x", 5), "x");

let thrown = null;

try {
    await L.delayedError("paha", 5);
} catch (error) {
    thrown = error.message;
}

on("delayedError", thrown, "paha");

const a = await L.chain(1);

on("ahela jälg",
    a.trace,
    ["sain sündmuse", "lisasin hinna", "finally"]);

on("chain hind", a.result.price, 24);

on("finally ei muuda väärtust",
    a.result.name,
    "Sügiskontsert");

const b = await L.chainWithAwait(1);

on("await hind", b.result.price, 24);
on("finally jookseb", b.trace.includes("finally"), true);

on("async annab Promise",
    L.chainWithAwait(1) instanceof Promise,
    true);

console.log("chain:", a);
console.log("chainWithAwait:", b);

const v = [80, 80, 80];

const s1 = Date.now();

await L.sequential(v);

const sequentialMs = Date.now() - s1;

const s2 = Date.now();

await L.parallel(v);

const parallelMs = Date.now() - s2;

on("sequential aeg", sequentialMs >= 230, true);
on("parallel aeg", parallelMs < 150, true);
on("parallel massiiv", await L.parallel([5, 6]), [5, 6]);

console.table({
    sequentialMs,
    parallelMs,
    speedup: (sequentialMs / parallelMs).toFixed(2)
});

const k = await L.settleAll([
    L.delayedValue("seatmap", 5),
    L.delayedError("soodustused kukkusid", 5),
    L.delayedValue("prices", 5)
]);

on("settleAll fulfilled", k.fulfilled, ["seatmap", "prices"]);

on("settleAll rejected",
    k.rejected,
    ["soodustused kukkusid"]);

on("settleAll ei viska", Array.isArray(k.fulfilled), true);

console.log("settleAll:", k);

let timeError = null;

const start = Date.now();

const work = L.delayedValue("hilja", 200).then(value => {
    console.log(
        "Algne töö lõpetas:",
        Date.now() - start,
        "ms"
    );

    return value;
});

try {
    await L.withTimeout(work, 50);
} catch (error) {
    timeError = error.message;

    console.log(
        "Ajalõpp:",
        Date.now() - start,
        "ms"
    );
}

on("withTimeout aeglane", timeError, "Ajalõpp 50 ms");

await work;

on("withTimeout kiire",
    await L.withTimeout(
        L.delayedValue("kiire", 5),
        100
    ),
    "kiire");

async function getNumber() {
    return 7;
}

console.log(
    "Arvu tagastav async on Promise:",
    getNumber() instanceof Promise
);

finish();
