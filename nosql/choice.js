import { randomUUID } from "node:crypto";

export const INTERFACE = [
    "findAll",
    "readTotal",
    "findById",
    "add",
    "update",
    "remove"
];

export function backendFits(backend) {
    const missing = INTERFACE.filter(
        method =>
            typeof backend?.[method] !== "function"
    );

    return {
        fits: missing.length === 0,
        missing
    };
}

function toEvent(document) {
    if (!document) {
        return null;
    }

    return {
        id: String(document._id),

        name: document.name,

        starts_at: document.startsAt instanceof Date
            ? document.startsAt
                .toISOString()
                .slice(0, 19)
                .replace("T", " ")
            : document.startsAt ?? null,

        seat_count: document.seatCount,

        price: Number(document.price),

        venue: document.venue ?? null
    };
}

function toFields(data) {
    const fields = {};

    const mapping = {
        name: "name",
        price: "price",
        starts_at: "startsAt",
        seat_count: "seatCount",
        venue: "venue"
    };

    for (const [source, target] of
        Object.entries(mapping)) {

        if (Object.hasOwn(data, source)) {
            fields[target] = source === "starts_at"
                ? new Date(data[source])
                : data[source];
        }
    }

    return fields;
}

function filterFor(options = {}) {
    const filter = {};

    if (options.search) {
        const search = String(options.search)
            .replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

        filter.name = {
            $regex: search,
            $options: "i"
        };
    }

    return filter;
}

export function mongoBackend(db) {
    const collection = db.collection("events");

    const sortFields = {
        id: "_id",
        name: "name",
        price: "price",
        starts_at: "startsAt",
        startsAt: "startsAt",
        seat_count: "seatCount"
    };

    return {
        async findAll(options = {}) {
            const per = Math.min(
                100,

                Math.max(
                    1,
                    Math.floor(Number(options.per) || 20)
                )
            );

            const page = Math.max(
                1,
                Math.floor(Number(options.page) || 1)
            );

            const sort = Object.hasOwn(
                sortFields,
                options.sort
            )
                ? sortFields[options.sort]
                : "startsAt";

            const dir =
                String(options.dir).toUpperCase() ===
                "DESC" ? -1 : 1;

            const rows = await collection
                .find(filterFor(options))

                .sort({
                    [sort]: dir,
                    _id: 1
                })

                .skip((page - 1) * per)
                .limit(per)
                .toArray();

            return rows.map(toEvent);
        },

        async readTotal(options = {}) {
            return collection.countDocuments(
                filterFor(options)
            );
        },

        async findById(id) {
            return toEvent(
                await collection.findOne({
                    _id: String(id)
                })
            );
        },

        async add(data) {
            const document = {
                _id: String(
                    data.id ?? randomUUID()
                ),

                ...toFields(data)
            };

            await collection.insertOne(document);

            return toEvent(document);
        },

        async update(id, data) {
            const fields = toFields(data);

            if (!Object.keys(fields).length) {
                return toEvent(
                    await collection.findOne({
                        _id: String(id)
                    })
                );
            }

            const document = await collection
                .findOneAndUpdate(
                    {
                        _id: String(id)
                    },

                    {
                        $set: fields
                    },

                    {
                        returnDocument: "after",
                        includeResultMetadata: false
                    }
                );

            return toEvent(document);
        },

        async remove(id) {
            const result = await collection
                .deleteOne({
                    _id: String(id)
                });

            return result.deletedCount === 1;
        }
    };
}

export const PORTABLE = {
    yes: [
        "CRUD",
        "Lehekülgede jaotus",
        "Andmete valideerimine rakenduses",
        "Repositooriumi liides",
        "Äriloogika"
    ],

    no: [
        "JOIN ja seosed",
        "reaalaja kuulajad",
        "skeemipiirangud",
        "Koondamiskonveier",
        "Tehingute ulatus",
        "Indeksite seadistamine"
    ]
};

export const CRITERIA = [
    {
        question: "Kas on vaja ranget kooskõla?",

        sql: "Jah, tehingud ja piirangud",

        mongo: "Dokumendi atomaarsus ja tehingud",

        firestore: "Dokumenditehingud"
    },

    {
        question: "Kas andmete kuju muutub?",

        sql: "Skeemi migratsioon",

        mongo: "Paindlikud dokumendid",

        firestore: "Paindlikud dokumendid"
    },

    {
        question: "Kas on vaja reaalaja uuendusi?",

        sql: "Vajab eraldi mehhanismi",

        mongo: "Change streams",

        firestore: "Reaalaja kuulajad"
    },

    {
        question: "Kas on vaja keerulisi aruandeid?",

        sql: "GROUP BY ja JOIN",

        mongo: "Koondamiskonveier",

        firestore: "EI OSKA suvalist rühmitamist"
    },

    {
        question: "Kas andmetel on keerulised seosed?",

        sql: "Välisvõtmed ja JOIN",

        mongo: "$lookup ja viited",

        firestore: "Puudub JOIN"
    }
];

export function advise({
    strictConsistency = false,
    reports = false,
    realtime = false,
    shapeStable = true
} = {}) {
    if (strictConsistency) {
        return "SQL";
    }

    if (realtime && !reports) {
        return "Firestore";
    }

    if (!shapeStable) {
        return "MongoDB";
    }

    if (reports) {
        return "SQL";
    }

    return "MongoDB";
}

export function hybridOk({
    sources,
    syncOneWay
}) {
    if (sources !== 1) {
        return {
            ok: false,

            reason:
                "Kaks algallikat lähevad aja jooksul lahku"
        };
    }

    if (!syncOneWay) {
        return {
            ok: false,

            reason:
                "Kahesuunaline sünkroon tekitab konflikte"
        };
    }

    return {
        ok: true,

        reason:
            "Üks algallikas ja ühesuunaline sünkroon"
    };
}

export const MIGRATION_STEPS = [
    "kopeeri andmed uude andmebaasi",

    "sünkrooni muudatused algallikast koopiasse",

    "võrdle andmeid ja lülita lugemine uuele baasile",

    "lõpeta vanasse kirjutamine, hoia vana ALLES",

    "kustuta vana andmebaas pärast kontrollimist"
];
