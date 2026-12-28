import * as V from "../nosql/choice.js";

import {
    makeMongo,
    clearMongo,
    trialEvent
} from "./nosql.js";

import {
    createCheck
} from "./c10-check.js";

const { on, finish } = createCheck();

on("Kuus meetodit",
    V.INTERFACE.length,
    6);

on("Sõltumatu liides",
    V.INTERFACE.some(
        method =>
            /_id|mongo|firestore|sql|snapshot/i
                .test(method)
    ),
    false);

const incomplete = {
    findAll: () => {},
    findById: () => {}
};

on("Puudulik liides",
    V.backendFits(incomplete).fits,
    false);

on("Puuduvad meetodid",
    V.backendFits(incomplete).missing.length,
    4);

on("Tühi liides",
    V.backendFits(null).fits,
    false);

const { client, db } = await makeMongo();

try {
    await clearMongo(db);

    for (let i = 1; i <= 5; i++) {
        await db.collection("events")
            .insertOne(trialEvent(i));
    }

    const backend = V.mongoBackend(db);

    on("MongoDB liides",
        V.backendFits(backend).fits,
        true);

    const all = await backend.findAll({
        per: 3
    });

    on("Lehekülg",
        all.length, 3);

    on("MongoDB ID puudub",
        [all[0]._id, typeof all[0].id],
        [undefined, "string"]);

    on("ID tüüp",
        typeof all[0].id,
        "string");

    on("Väljade nimed",
        [
            "starts_at" in all[0],
            "seat_count" in all[0],
            "startsAt" in all[0],
            "seatCount" in all[0]
        ],
        [true, true, false, false]);

    on("Koguarv",
        await backend.readTotal(),
        5);

    console.log("Repositooriumi objekt:");
    console.log(all[0]);

    const one = await backend.findById(
        all[0].id
    );

    on("Leitud sündmus",
        one.name,
        all[0].name);

    on("Puuduv sündmus",
        await backend.findById("ei-ole"),
        null);

    const fresh = await backend.add({
        id: "uus1",
        name: "Uus sündmus",
        price: 15,
        seat_count: 10
    });

    on("Lisatud sündmus",
        fresh.name,
        "Uus sündmus");

    const stored = await db
        .collection("events")
        .findOne({
            _id: "uus1"
        });

    on("Väljade teisendamine",
        [
            fresh.seat_count,
            stored.seatCount
        ],
        [10, 10]);

    const changed = await backend.update(
        "uus1",
        { price: 18 }
    );

    on("Hind muudetud",
        changed.price,
        18);

    on("Puuduv muudatus",
        await backend.update(
            "ei-ole",
            { price: 1 }
        ),
        null);

    on("Kustutamine",
        await backend.remove("uus1"),
        true);

    on("Teine kustutamine",
        await backend.remove("uus1"),
        false);

    console.log("Lisatud objekt:", fresh);
    console.log("Muudetud objekt:", changed);

    on("Porteeritavus",
        [
            V.PORTABLE.yes.length >= 4,
            V.PORTABLE.no.length >= 5
        ],
        [true, true]);

    on("Reaalaja kuulajad",
        V.PORTABLE.no.some(
            item => item.includes("reaalaja")
        ),
        true);

    on("Skeemipiirangud",
        V.PORTABLE.no.some(
            item => item.includes("skeemipiirangud")
        ),
        true);

    on("CRUD",
        V.PORTABLE.yes.some(
            item => item.includes("CRUD")
        ),
        true);

    on("Küsimused",
        V.CRITERIA.every(
            item => item.question.endsWith("?")
        ),
        true);

    on("Kolm andmebaasi",
        V.CRITERIA.every(
            item =>
                Boolean(item.sql) &&
                Boolean(item.mongo) &&
                Boolean(item.firestore)
        ),
        true);

    on("Viis kriteeriumi",
        V.CRITERIA.length,
        5);

    on("Firestore aruanded",
        V.CRITERIA.find(
            item =>
                item.question.includes("aruande")
        )?.firestore.includes("EI OSKA"),
        true);

    const decisions = [
        {
            name: "strictReports",

            input: {
                strictConsistency: true,
                reports: true
            },

            expected: "SQL"
        },

        {
            name: "realtimeNoReports",

            input: {
                strictConsistency: false,
                reports: false,
                realtime: true
            },

            expected: "Firestore"
        },

        {
            name: "shapeChangesReports",

            input: {
                strictConsistency: false,
                reports: true,
                realtime: false,
                shapeStable: false
            },

            expected: "MongoDB"
        },

        {
            name: "strictOnly",

            input: {
                strictConsistency: true,
                reports: false,
                realtime: false,
                shapeStable: true
            },

            expected: "SQL"
        }
    ];

    console.log("Andmebaasi valik:");

    console.table(
        decisions.map(item => ({
            kind: item.name,
            database: V.advise(item.input)
        }))
    );

    for (const item of decisions) {
        on(item.name,
            V.advise(item.input),
            item.expected);
    }

    const oneWay = V.hybridOk({
        sources: 1,
        syncOneWay: true
    });

    const twoSources = V.hybridOk({
        sources: 2,
        syncOneWay: true
    });

    const twoWays = V.hybridOk({
        sources: 1,
        syncOneWay: false
    });

    on("Üks algallikas",
        oneWay.ok, true);

    on("Kaks algallikat",
        twoSources.ok, false);

    on("Kahesuunaline sünkroon",
        twoWays.ok, false);

    on("Põhjendus",
        twoSources.reason.includes("lahku"),
        true);

    console.log("Hübriid:");
    console.table({
        oneWay,
        twoSources,
        twoWays
    });

    on("Migratsiooni sammud",
        V.MIGRATION_STEPS.length,
        5);

    on("Vana baas kustutatakse viimasena",
        V.MIGRATION_STEPS[4]
            .startsWith("kustuta vana"),
        true);

    on("Vana baasi säilitamine",
        V.MIGRATION_STEPS[3].includes("lõpeta") &&
        V.MIGRATION_STEPS[3].includes("ALLES"),
        true);

    console.log("Migratsiooni sammud:");

    V.MIGRATION_STEPS.forEach(
        (step, i) => console.log(i + 1, step)
    );

} finally {
    await clearMongo(db);
    await client.close();
}

finish();
