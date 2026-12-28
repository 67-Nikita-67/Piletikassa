import * as M from "../nosql/mongo.js";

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

let settingsError = "";

try {
    M.readSettings({
        MONGO_URL: "x"
    });
} catch (error) {
    settingsError = error.message;
}

on("Puuduv seadistus",
    settingsError.includes("MONGO_DB"),
    true);

on("Korras seadistus",
    M.readSettings({
        MONGO_URL: "u",
        MONGO_DB: "d"
    }).db,
    "d");

on("Skalaar",
    M.safeEquals("test@example.ee"),
    "test@example.ee");

let injectionError = null;

try {
    M.safeEquals({ $ne: null });
} catch (error) {
    injectionError = error.constructor.name;
}

on("Operaator keelatud",
    injectionError, "TypeError");

on("Null lubatud",
    M.safeEquals(null), null);

on("Ankurdatud otsing",
    M.buildFilter({
        search: "Proovis"
    }).name.$regex.startsWith("^"),
    true);

on("Regex põgendamine",
    M.buildFilter({
        search: ".*"
    }).name.$regex,
    "^\\.\\*");

on("Hinnavahemik",
    M.buildFilter({
        priceFrom: 10,
        priceTo: 20
    }).price,
    {
        $gte: 10,
        $lte: 20
    });

on("Tühi filter",
    M.buildFilter({}), {});

const { client, db } = await makeMongo();

try {
    const N = Number(process.env.ROWS ?? 2000);

    await fillMongo(db, N);
    await warmUp(db);

    const indexes = await M.makeIndexes(db);

    console.log("Indeksid:");
    console.table(
        indexes.map(index => ({
            name: index.name,
            key: JSON.stringify(index.key)
        }))
    );

    on("Indeksite arv",
        indexes.length,
        M.INDEXES.length + 1);

    const page1 = await M.list(db, {
        page: 1,
        per: 10
    });

    const page2 = await M.list(db, {
        page: 2,
        per: 10
    });

    on("Lehekülg",
        page1.rows.length, 10);

    on("Koguarv",
        page1.total, N);

    on("Korduvad dokumendid",
        new Set(
            [...page1.rows, ...page2.rows]
                .map(row => String(row._id))
        ).size,
        20);

    on("Projektsioon",
        page1.rows[0].seats,
        undefined);

    on("Väljade tüübid",
        [
            typeof page1.rows[0].name,
            typeof page1.rows[0].price
        ],
        ["string", "number"]);

    on("Pesastatud väli",
        typeof page1.rows[0].venue.name,
        "string");

    on("Järjestus",
        page1.rows.every(
            (row, i) =>
                i === 0 ||
                page1.rows[i - 1].startsAt <=
                    row.startsAt
        ),
        true);

    on("Täpne otsing",
        (await M.list(db, {
            search: "Proovisündmus 00001"
        })).total,
        1);

    on("Otsing nime keskelt",
        (await M.list(db, {
            search: "sündmus"
        })).total,
        0);

    await db.collection("trial")
        .drop().catch(() => {});

    const schema = await M.makeCollectionWithSchema(
        db,
        "trial"
    );

    on("Skeem loodud",
        schema.created, true);

    on("Range skeem",
        [schema.level, schema.action],
        ["strict", "error"]);

    function valid() {
        return {
            name: "Sügiskontsert",
            startsAt: new Date(),
            price: 24,
            seatCount: 12,

            venue: {
                name: "Vanemuine",
                city: "Tartu"
            }
        };
    }

    async function add(document) {
        try {
            await db.collection("trial")
                .insertOne(document);

            return "PASSED";

        } catch (error) {
            return error.code === 121
                ? "VALIDATION_ERROR"
                : String(error.code);
        }
    }

    const validation = {
        valid: await add(valid()),

        missing: await add({
            name: "X",
            price: 1
        }),

        badDate: await add({
            ...valid(),
            startsAt: "2026-10-04"
        }),

        badPrice: await add({
            ...valid(),
            price: -1
        }),

        zeroSeats: await add({
            ...valid(),
            seatCount: 0
        }),

        badVenue: await add({
            ...valid(),
            venue: { name: "X" }
        })
    };

    for (const [name, result] of
        Object.entries(validation)) {

        on(name, result,
            name === "valid"
                ? "PASSED"
                : "VALIDATION_ERROR");
    }

    const beforeId = valid();

    await db.collection("trial")
        .insertOne(beforeId);

    on("MongoDB lisas ID",
        typeof beforeId._id,
        "object");

    const extra = await add({
        ...valid(),
        newField: "midagi"
    });

    on("Lisaväli lubatud",
        extra, "PASSED");

    console.log("Valideerimine:");

    console.table({
        ...validation,
        extra
    });

    const events = db.collection("events");

    const noStats = M.explainPlan(
        await events.find({})
            .explain("queryPlanner")
    );

    on("Ilma statistikata",
        noStats.gradable, false);

    on("Ilma statistikata ei hinnata",
        noStats.ok, false);

    async function explain(filter, sort = {}) {
        return M.explainPlan(
            await events.find(filter)
                .sort(sort)
                .explain("executionStats")
        );
    }

    const p1 = await explain(
        {
            startsAt: {
                $gte: new Date(0)
            }
        },
        {
            startsAt: 1,
            _id: 1
        }
    );

    on("IXSCAN",
        p1.stages.includes("IXSCAN"),
        true);

    const p2 = await explain({
        soldTotal: 0
    });

    on("COLLSCAN",
        p2.warnings[0]?.includes("COLLSCAN"),
        true);

    const p3 = await explain(
        {},
        { price: 1 }
    );

    on("Indekseerimata sort",
        p3.ok, false);

    const anchored = await explain({
        name: {
            $regex: "^Proovisündmus 001"
        }
    });

    const unanchored = await explain({
        name: {
            $regex: "ndmus 001"
        }
    });

    console.log("Regex EXPLAIN:");

    console.table([
        {
            kind: "anchored",
            stages: anchored.stages.join(", "),
            examined: anchored.examined,
            returned: anchored.returned,
            ratio: anchored.ratio,
            ok: anchored.ok
        },

        {
            kind: "unanchored",
            stages: unanchored.stages.join(", "),
            examined: unanchored.examined,
            returned: unanchored.returned,
            ratio: unanchored.ratio,
            ok: unanchored.ok
        }
    ]);

    on("Mõlemad IXSCAN",
        [
            anchored.stages.includes("IXSCAN"),
            unanchored.stages.includes("IXSCAN")
        ],
        [true, true]);

    on("Regex efektiivsus",
        [anchored.ok, unanchored.ok],
        [true, false]);

    on("Kogu indeks",
        unanchored.examined >= N,
        true);

    on("Hea suhe",
        anchored.ratio < M.RATIO_LIMIT,
        true);

    const a = await clock(() =>
        events.find({
            name: {
                $regex: "^Proovisündmus 001"
            }
        }).toArray()
    );

    const b = await clock(() =>
        events.find({
            name: {
                $regex: "ndmus 001"
            }
        }).toArray()
    );

    console.table({
        anchoredMs: a.ms,
        unanchoredMs: b.ms
    });

    on("Sama tulemus",
        a.result.length,
        b.result.length);

} finally {
    await clearMongo(db);
    await client.close();
}

finish();
