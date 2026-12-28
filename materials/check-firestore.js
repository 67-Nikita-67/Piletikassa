import * as F from "../nosql/firestore.js";

import {
    makeFirestore,
    closeFirestore,
    clearFirestore,
    clock
} from "./nosql.js";

import {
    createCheck
} from "./c10-check.js";

const { on, finish } = createCheck();

const segments = path => path.split("/").length;

on("Kollektsiooni tee",
    segments(F.PATHS.events) % 2, 1);

on("Dokumendi tee",
    segments("events/s1") % 2, 0);

on("Alamkollektsioon",
    segments(F.PATHS.seats("s1")) % 2, 1);

on("Koha tee",
    F.PATHS.seat("s1", 3, 4),
    "events/s1/seats/r3n4");

on("Koha ID",
    F.seatId(3, 4),
    "r3n4");

on("Dokumendi piir",
    F.DOC_LIMIT,
    1024 * 1024);

const index = F.neededIndex({
    collection: "events",
    equalities: ["venue.city"],
    order: ["startsAt"]
});

on("Komposiitindeks",
    index.composite, true);

on("Väljade järjekord",
    index.fields,
    ["venue.city", "startsAt"]);

on("Üks väli",
    F.neededIndex({
        collection: "events",
        order: ["startsAt"]
    }).composite,
    false);

on("Korduv väli",
    F.neededIndex({
        collection: "events",
        equalities: ["a"],
        order: ["a"]
    }).fields,
    ["a"]);

on("Võrratus",
    F.neededIndex({
        collection: "events",
        equalities: ["city"],
        inequalities: ["price"],
        order: ["startsAt"]
    }).fields,
    ["city", "price", "startsAt"]);

on("Piirangud",
    F.CANNOT_DO.length >= 5,
    true);

on("JOIN puudub",
    F.CANNOT_DO.some(
        item => item.startsWith("JOIN")
    ),
    true);

await clearFirestore();

const db = makeFirestore();
let stop;

async function waitFor(condition, ms = 10000) {
    const end = Date.now() + ms;

    while (!condition() && Date.now() < end) {
        await new Promise(
            resolve => setTimeout(resolve, 50)
        );
    }
}

try {
    await F.makeEvent(db, "s1", {
        name: "Sügiskontsert",

        startsAt: new Date(
            "2026-10-04T19:00:00Z"
        ),

        price: 24,

        venue: {
            name: "Vanemuine",
            city: "Tartu"
        }
    });

    const paths = await F.makeSeats(
        db,
        "s1",
        3,
        4
    );

    on("12 kohta",
        paths.length, 12);

    const event = await F.readEvent(db, "s1");

    on("Sündmus",
        event.name, "Sügiskontsert");

    on("Alamkollektsioon ei tulnud kaasa",
        event.seats,
        undefined);

    on("Eraldi lugemine",
        (await F.readAll(
            db.collection(F.PATHS.seats("s1"))
        )).length,
        12);

    on("Puuduv sündmus",
        await F.readEvent(db, "puudub"),
        null);

    const missing = await F.markSold(
        db, "s1", 9, 9, "k1"
    ).then(
        () => "passed",
        () => "failed"
    );

    on("Puuduv koht",
        missing, "failed");

    const notices = [];

    let listenerError = null;

    stop = F.watchFreeSeats(db, "s1", {
        onChange: item => notices.push(item),

        err: error => {
            listenerError = error.message;
        }
    });

    await waitFor(() =>
        notices.length > 0 ||
        listenerError !== null
    );

    if (listenerError) {
        throw new Error(listenerError);
    }

    on("Esimene teade",
        notices.length >= 1,
        true);

    on("Vabu kohti alguses",
        notices[0]?.free,
        12);

    on("Added sündmused",
        notices[0]?.changes.filter(
            item => item.kind === "added"
        ).length,
        12);

    const before = notices.length;

    await F.markSold(
        db,
        "s1",
        1,
        1,
        "k1"
    );

    await waitFor(() =>
        notices.length > before
    );

    const last = notices[notices.length - 1];

    on("Uus teade",
        notices.length > before,
        true);

    on("Vabu pärast müüki",
        last?.free,
        11);

    on("Removed sündmus",
        last?.changes.some(
            item =>
                item.kind === "removed" &&
                item.id === "r1n1"
        ),
        true);

    console.log("Kuulaja:");

    console.table(
        notices.map((item, i) => ({
            notice: i + 1,
            free: item.free,

            added: item.changes.filter(
                c => c.kind === "added"
            ).length,

            removed: item.changes.filter(
                c => c.kind === "removed"
            ).length
        }))
    );

    stop();
    stop = null;

    console.log(
        "Kuulaja teadete arv:",
        notices.length
    );

    await F.makeEvent(db, "s2", {
        name: "Teine sündmus",
        startsAt: new Date("2026-11-01"),
        price: 10,

        venue: {
            name: "Saal",
            city: "Tallinn"
        }
    });

    await F.makeSeats(db, "s2", 2, 2);

    const group = await F.readAll(
        F.allFreeSeats(db, { per: 50 })
    );

    console.log(
        "Kollektsioonirühma vabad kohad:",
        group.length
    );

    on("Kõigi sündmuste kohad",
        group.length, 15);

    const events = db.collection(F.PATHS.events);

    const composite = await clock(() =>
        F.readAll(
            events
                .where("venue.city", "==", "Tartu")
                .orderBy("startsAt")
                .limit(5)
        )
    );

    console.log(
        "Komposiitindeks:",
        composite.ms,
        "ms,",
        composite.result.length,
        "dokumenti"
    );

    on("Komposiitindeks emulaatoris",
        composite.result.length >= 1,
        true);

    on("Indeksid kirjeldatud",
        F.INDEXES.length >= 2,
        true);

    const oldRule = await events
        .where("price", ">", 10)
        .orderBy("startsAt")
        .get()
        .then(
            result => result.size,
            error => error.message
        );

    console.log(
        "Võrratus ja orderBy:",
        oldRule
    );

    on("Võrratus ja orderBy",
        typeof oldRule,
        "number");

    const two = await events
        .where("price", ">", 10)
        .where(
            "startsAt",
            ">",
            new Date("2020-01-01")
        )
        .get()
        .then(
            result => result.size,
            error => error.message
        );

    console.log("Kaks võrratust:", two);

    on("Kaks võrratust",
        typeof two,
        "number");

    const page1 = await events
        .orderBy("startsAt")
        .limit(1)
        .get();

    const page2 = await events
        .orderBy("startsAt")
        .startAfter(page1.docs[0])
        .limit(1)
        .get();

    on("Kursor",
        page1.docs[0].id ===
        page2.docs[0]?.id,
        false);

} finally {
    if (stop) {
        stop();
    }

    await clearFirestore();
    await closeFirestore();
}

finish();
