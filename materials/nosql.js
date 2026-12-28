import { MongoClient } from "mongodb";

import {
    initializeApp,
    deleteApp
} from "firebase-admin/app";

import {
    getFirestore
} from "firebase-admin/firestore";

export const MONGO_URL =
    process.env.MONGO_URL ??
    "mongodb://127.0.0.1:27019";

export const MONGO_DB =
    process.env.MONGO_DB ?? "piletikassa_c10";

export const FS_HOST = "127.0.0.1";
export const FS_PORT = 8085;

export async function makeMongo() {
    const client = new MongoClient(MONGO_URL, {
        serverSelectionTimeoutMS: 3000
    });

    await client.connect();

    return {
        client,
        db: client.db(MONGO_DB)
    };
}

export async function replicaSet(db) {
    const info = await db.admin().command({
        hello: 1
    });

    return info.setName ?? null;
}

process.env.FIRESTORE_EMULATOR_HOST =
    FS_HOST + ":" + FS_PORT;

let fsApp = null;

export function makeFirestore(name = "trial") {
    fsApp = initializeApp(
        {
            projectId: "piletikassa-demo"
        },
        name + "-" + Date.now()
    );

    return getFirestore(fsApp);
}

export async function closeFirestore() {
    if (fsApp) {
        await deleteApp(fsApp);
        fsApp = null;
    }
}

export const CITIES = [
    "Tartu",
    "Tallinn",
    "Pärnu",
    "Viljandi"
];

export function trialEvent(i) {
    const city = CITIES[i % CITIES.length];
    const seats = [];

    for (let row = 1; row <= 3; row++) {
        for (let number = 1; number <= 4; number++) {
            seats.push({
                row,
                number,
                sold: false
            });
        }
    }

    return {
        _id: "s" + String(i).padStart(5, "0"),

        name:
            "Proovisündmus " +
            String(i).padStart(5, "0"),

        startsAt: new Date(
            Date.UTC(2026, i % 12, 15, 19, 0, 0)
        ),

        price: (i % 90) + 10,

        seatCount: seats.length,

        soldTotal: 0,

        venue: {
            name: "Saal " + city,
            city
        },

        seats
    };
}

export async function clearMongo(db) {
    if (
        db.databaseName !== "piletikassa_c10" ||
        MONGO_URL !== "mongodb://127.0.0.1:27019"
    ) {
        throw new Error("Lubatud ainult kohalik C10 testbaas");
    }

    for (const name of [
        "events",
        "tickets",
        "orders",
        "trial"
    ]) {
        const collection = db.collection(name);

        await collection.deleteMany({});

        try {
            await collection.dropIndexes();
        } catch (error) {
            if (error.code !== 26) {
                throw error;
            }
        }
    }
}

export async function fillMongo(db, n = 2000) {
    await clearMongo(db);

    const events = Array.from(
        { length: n },
        (_, i) => trialEvent(i)
    );

    if (events.length) {
        await db.collection("events").insertMany(events);
    }

    return n;
}

export async function clearFirestore() {
    const url =
        "http://127.0.0.1:8085" +
        "/emulator/v1/projects/piletikassa-demo" +
        "/databases/(default)/documents";

    const response = await fetch(url, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error(
            "Emulaatori tühjendamine kukkus: " +
            response.status
        );
    }
}

export async function clock(action) {
    const start = performance.now();

    const result = await action();

    return {
        ms: Math.round(performance.now() - start),
        result
    };
}

export async function warmUp(db, times = 5) {
    for (let i = 0; i < times; i++) {
        await db.command({ ping: 1 });
    }
}
