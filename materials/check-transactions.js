import * as T from "../nosql/transactions.js";

import {
    makeMongo,
    clearMongo,
    trialEvent,
    replicaSet
} from "./nosql.js";

import {
    createCheck
} from "./c10-check.js";

const { on, finish } = createCheck();

const BUYERS = Number(
    process.env.BUYERS ?? 100
);

const { client, db } = await makeMongo();

const events = db.collection("events");
const orders = db.collection("orders");

async function reset() {
    await clearMongo(db);

    await events.insertOne(
        trialEvent(1)
    );
}

async function current() {
    const item = await events.findOne({
        _id: "s00001"
    });

    return {
        sold: item.seats.filter(
            seat => seat.sold
        ).length,

        counter: item.soldTotal
    };
}

function atOnce(action) {
    return Promise.allSettled(
        Array.from(
            { length: BUYERS },
            () => action()
        )
    );
}

const input = {
    eventId: "s00001",
    row: 1,
    number: 1,
    userId: "k1"
};

try {
    const set = await replicaSet(db);

    console.log("replicaSet:", set);

    await reset();

    const wrong = await atOnce(
        () => T.buyWRONG(db, input)
    );

    const wrongState = await current();

    const wrongOk = wrong.filter(
        result => result.value?.ok
    ).length;

    on("Vale kood: üks koht",
        wrongState.sold, 1);

    on("Vale loendur",
        wrongState.counter > 1, true);

    on("Valed õnnestumised",
        wrongOk > 1, true);

    await reset();

    const right = await atOnce(
        () => T.buySeat(db, input)
    );

    const rightState = await current();

    const succeeded = right.filter(
        result => result.value?.ok
    ).length;

    const refused = right.filter(
        result =>
            result.value &&
            !result.value.ok
    ).length;

    const rejected = right.filter(
        result => result.status === "rejected"
    ).length;

    console.log("Samaaegsed ostud:", BUYERS);

    console.table([
        {
            kind: "buyWRONG",
            ...wrongState,
            success: wrongOk
        },

        {
            kind: "buySeat",
            ...rightState,
            success: succeeded,
            refused,
            throws: rejected
        }
    ]);

    on("Üks müüdud koht",
        rightState.sold, 1);

    on("Õige loendur",
        rightState.counter, 1);

    on("Üks õnnestumine",
        succeeded, 1);

    on("Keeldumised",
        refused, BUYERS - 1);

    on("Erindeid ei ole",
        rejected, 0);

    on("Keeldumise põhjus",
        right.find(
            result =>
                result.value &&
                !result.value.ok
        )?.value.reason,
        "koht on müüdud");

    if (!set) {
        throw new Error(
            "Replica Set puudub"
        );
    }

    await reset();

    const first = await T.buyInTwoPlaces(
        client,
        db,

        {
            eventId: "s00001",

            seats: [
                { row: 1, number: 1 },
                { row: 1, number: 2 }
            ],

            userId: "k1"
        }
    );

    on("Tehing õnnestus",
        first.ok, true);

    on("Kaks müüdud kohta",
        (await current()).sold,
        2);

    on("Ostudokument",
        await orders.countDocuments({}),
        1);

    const second = await T.buyInTwoPlaces(
        client,
        db,

        {
            eventId: "s00001",

            seats: [
                { row: 2, number: 1 },
                { row: 1, number: 2 }
            ],

            userId: "k2"
        }
    );

    on("Teine ost keeldus",
        second.ok, false);

    on("Rollback: kohtade arv",
        (await current()).sold,
        2);

    on("Rollback: ostude arv",
        await orders.countDocuments({}),
        1);

    console.log("Esimene tehing:", first);
    console.log("Teine tehing:", second);
    console.log("Pärast rollback:", await current());

    await reset();

    await events.insertOne(trialEvent(2));

    const batch = await T.batchUpdate(
        db,

        [
            {
                id: "s00001",
                set: { name: "Uus üks" }
            },

            {
                id: "s00002",
                set: { name: "Uus kaks" }
            },

            {
                id: "puudub",
                set: { name: "Ei leia" }
            }
        ]
    );

    console.log("Pakktoiming:");
    console.table(batch);

    on("Kaks sobivat",
        batch.match, 2);

    on("Puuduv id pole viga",
        batch.errors, 0);

    on("Muudatus jäi alles",
        (await events.findOne({
            _id: "s00001"
        })).name,
        "Uus üks");

    on("Pakk ei ole tehing",
        T.BATCH_VS_TX.batch.rollback,
        "EI OLE");

    on("CAP P",
        T.CAP.P.includes("EI OLE valik"),
        true);

    const free = T.allowsEventual({
        what: "free seats",
        lagOk: true
    });

    on("Vabad kohad",
        free.allows, false);

    on("Otsus",
        free.reason.includes("OTSUS"),
        true);

    const views = T.allowsEventual({
        what: "views",
        lagOk: true
    });

    on("Vaatamised",
        views.allows, true);

    console.log("Lõppkooskõla:");
    console.table({ free, views });

} finally {
    await clearMongo(db);
    await client.close();
}

finish();
