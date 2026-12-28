import { readFileSync } from "node:fs";

import {
    MONGO_URL,
    FS_PORT,
    CITIES,
    makeMongo,
    replicaSet,
    trialEvent,
    fillMongo,
    clearMongo,
    warmUp,
    clock
} from "./nosql.js";

import {
    createCheck
} from "./c10-check.js";

const { on, finish } = createCheck();

on("MongoDB aadress",
    MONGO_URL,
    "mongodb://127.0.0.1:27019");

const { client, db } = await makeMongo();

try {
    const set = await replicaSet(db);

    console.log("replicaSet:", set);
    console.log("Andmebaas:", db.databaseName);

    on("Replica Set", set, "rs0");

    const event = trialEvent(7);

    on("ID",
        event._id, "s00007");

    on("Kohti",
        event.seats.length, 12);

    on("Kohtade arv",
        event.seatCount,
        event.seats.length);

    on("Müüdud kohti",
        event.seats.filter(s => s.sold).length,
        0);

    on("Linn",
        CITIES.includes(event.venue.city),
        true);

    on("Kuupäev",
        event.startsAt instanceof Date,
        true);

    on("Samad andmed",
        event, trialEvent(7));

    const count = await fillMongo(db, 200);

    on("Lisatud",
        count, 200);

    on("Kollektsiooni suurus",
        await db.collection("events")
            .countDocuments({}),
        200);

    on("Linnade arv",
        (await db.collection("events")
            .distinct("venue.city")).length,
        4);

    await db.collection("events").createIndex({
        "venue.city": 1
    });

    await clearMongo(db);

    on("Tühjendatud",
        await db.collection("events")
            .countDocuments({}),
        0);

    const indexes = await db
        .collection("events")
        .listIndexes()
        .toArray();

    on("Indeksid eemaldatud",
        indexes.map(i => i.name),
        ["_id_"]);

    let cleared = true;

    try {
        await clearMongo(db);
    } catch {
        cleared = false;
    }

    on("Teine tühjendamine",
        cleared, true);

    await warmUp(db, 2);

    const result = await clock(
        async () => 42
    );

    on("Clock tulemus",
        result.result, 42);

    on("Clock aeg",
        Number.isInteger(result.ms) &&
        result.ms >= 0,
        true);

    const config = JSON.parse(
        readFileSync(
            new URL(
                "./firebase.json",
                import.meta.url
            ),
            "utf8"
        )
    );

    on("Firestore port",
        FS_PORT,
        config.emulators.firestore.port);

} finally {
    await client.close();
}

finish();
