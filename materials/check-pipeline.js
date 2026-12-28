import * as K from "../nosql/pipeline.js";

import {
    makeMongo,
    fillMongo,
    clearMongo,
    warmUp,
    clock
} from "./nosql.js";

import {
    createCheck
} from "./c10-check.js";

const { on, finish } = createCheck();

const { client, db } = await makeMongo();

try {
    const N = Number(process.env.ROWS ?? 2000);

    await fillMongo(db, N);

    const events = db.collection("events");

    await events.createIndex({
        "venue.city": 1
    });

    await warmUp(db);

    const summary = await events
        .aggregate(K.citySummary())
        .toArray();

    console.log("Linnade koond:");
    console.table(summary);

    on("Neli linna",
        summary.length, 4);

    on("Välja kuju",
        [
            summary[0]._id,
            typeof summary[0].city
        ],
        [undefined, "string"]);

    on("Kõik sündmused",
        summary.reduce(
            (sum, row) => sum + row.eventCount,
            0
        ),
        N);

    on("Keskmine hind",
        Math.abs(
            summary[0].avgPrice * 100 -
            Math.round(summary[0].avgPrice * 100)
        ) < 0.000001,
        true);

    on("Kahanev järjestus",
        summary.every(
            (row, i) => i === 0 ||
                summary[i - 1].eventCount >=
                row.eventCount
        ),
        true);

    const bad = await clock(() =>
        events.aggregate(K.BAD_ORDER).toArray()
    );

    const good = await clock(() =>
        events.aggregate(K.GOOD_ORDER).toArray()
    );

    on("Sama tulemus",
        bad.result[0].eventCount,
        good.result[0].eventCount);

    function findNumbers(
        object,
        field,
        result = []
    ) {
        if (object && typeof object === "object") {
            for (const [key, value] of
                Object.entries(object)) {

                if (
                    key === field &&
                    typeof value === "number"
                ) {
                    result.push(value);
                } else {
                    findNumbers(value, field, result);
                }
            }
        }

        return result;
    }

    async function measure(pipeline) {
        const explanation = await events
            .aggregate(pipeline)
            .explain("executionStats");

        const docs = findNumbers(
            explanation,
            "totalDocsExamined"
        );

        const keys = findNumbers(
            explanation,
            "totalKeysExamined"
        );

        return {
            documents: docs.length
                ? Math.max(...docs)
                : null,

            keys: keys.length
                ? Math.max(...keys)
                : 0
        };
    }

    const badStats = await measure(K.BAD_ORDER);
    const goodStats = await measure(K.GOOD_ORDER);

    console.log("Konveieri etappide järjekord:");

    console.table([
        {
            kind: "$group enne $match",
            ms: bad.ms,
            ...badStats
        },

        {
            kind: "$match enne $group",
            ms: good.ms,
            ...goodStats
        }
    ]);

    on("Vähem dokumente",
        goodStats.documents !== null &&
        badStats.documents !== null &&
        goodStats.documents < badStats.documents,
        true);

    on("Kaetud indeks",
        goodStats.documents,
        0);

    on("Filter esimene",
        K.filterIsFirst(K.GOOD_ORDER).ok,
        true);

    on("Filter hiljem",
        K.filterIsFirst(K.BAD_ORDER).ok,
        false);

    on("Etapi number",
        K.filterIsFirst(K.BAD_ORDER)
            .reason.includes("2."),
        true);

    on("Ilma filtrita",
        K.filterIsFirst([
            { $sort: { _id: 1 } }
        ]).ok,
        true);

    on("Etappide nimed",
        K.stageNames(K.GOOD_ORDER),
        ["$match", "$group"]);

    const source = await events
        .find({})
        .project({ _id: 1 })
        .toArray();

    const tickets = source
        .filter((_, i) => i % 10 === 0)
        .map((row, i) => ({
            _id: "p" + i,
            eventId: row._id
        }));

    await db.collection("tickets")
        .insertMany(tickets);

    await db.collection("tickets")
        .createIndex({ eventId: 1 });

    const orders = await clock(() =>
        events
            .aggregate(K.orderSummary())
            .limit(20)
            .toArray()
    );

    console.log("$lookup:", orders.ms, "ms");

    on("Müüdud kohtade tüüp",
        typeof orders.result[0].sold,
        "number");

    on("Vabad kohad",
        orders.result[0].free,
        orders.result[0].seatCount -
        orders.result[0].sold);

    on("Piletimassiiv eemaldatud",
        orders.result[0].tickets,
        undefined);

    const all = await events
        .aggregate(K.orderSummary())
        .toArray();

    on("Piletite koguarv",
        all.reduce(
            (sum, row) => sum + row.sold,
            0
        ),
        tickets.length);

    on("Sage lugemine",
        K.adviseSummary({
            timesPerDay: 5000,
            accuracyNeed: "instant"
        }),
        "counter in document");

    on("Päeva aruanne",
        K.adviseSummary({
            timesPerDay: 1,
            accuracyNeed: "report"
        }),
        "pipeline");

    let count = 0;

    const rows = await K.aggregateAsStream(
        db,

        [
            { $match: {} },
            { $project: { _id: 1 } }
        ],

        () => { count++; }
    );

    on("Voona lugemine",
        [rows, count],
        [N, N]);

    console.log("Voona loetud:", rows);
    console.table(K.LIMITS);

    on("Piirid",
        Object.keys(K.LIMITS).sort(),
        ["document", "result", "stage"]);

} finally {
    await clearMongo(db);
    await client.close();
}

finish();
