export {
    readSettings,
    makeClient
} from "../materials/c10-settings.js";

export const RATIO_LIMIT = 10;

export const INDEXES = [
    { name: 1 },
    { startsAt: 1, _id: 1 },
    { "venue.city": 1, startsAt: 1 }
];

export async function makeIndexes(db) {
    const collection = db.collection("events");

    for (const index of INDEXES) {
        await collection.createIndex(index);
    }

    return collection.listIndexes().toArray();
}

export const EVENT_SCHEMA = {
    bsonType: "object",

    required: [
        "name",
        "startsAt",
        "price",
        "seatCount",
        "venue"
    ],

    properties: {
        name: {
            bsonType: "string",
            minLength: 1
        },

        startsAt: {
            bsonType: "date"
        },

        price: {
            bsonType: [
                "int",
                "long",
                "double",
                "decimal"
            ],
            minimum: 0
        },

        seatCount: {
            bsonType: ["int", "long"],
            minimum: 1
        },

        venue: {
            bsonType: "object",

            required: ["name", "city"],

            properties: {
                name: {
                    bsonType: "string"
                },

                city: {
                    bsonType: "string"
                }
            }
        }
    }
};

export async function makeCollectionWithSchema(
    db,
    name
) {
    const options = {
        validator: {
            $jsonSchema: EVENT_SCHEMA
        },

        validationLevel: "strict",
        validationAction: "error"
    };

    const exists = await db
        .listCollections({ name })
        .hasNext();

    if (exists) {
        await db.command({
            collMod: name,
            ...options
        });
    } else {
        await db.createCollection(name, options);
    }

    return {
        created: !exists,
        level: "strict",
        action: "error"
    };
}

export function safeEquals(value) {
    if (
        value === null ||
        typeof value === "string" ||
        typeof value === "boolean" ||
        (
            typeof value === "number" &&
            Number.isFinite(value)
        )
    ) {
        return value;
    }

    throw new TypeError("Lubatud on ainult skalaar");
}

function escapeRegex(value) {
    return String(safeEquals(value))
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildFilter({
    search,
    city,
    priceFrom,
    priceTo
} = {}) {
    const filter = {};

    if (search) {
        filter.name = {
            $regex: "^" + escapeRegex(search)
        };
    }

    if (city !== undefined) {
        filter["venue.city"] = safeEquals(city);
    }

    if (priceFrom !== undefined ||
        priceTo !== undefined) {

        filter.price = {};

        if (priceFrom !== undefined) {
            filter.price.$gte = safeEquals(priceFrom);
        }

        if (priceTo !== undefined) {
            filter.price.$lte = safeEquals(priceTo);
        }
    }

    return filter;
}

export async function list(db, options = {}) {
    const page = Math.max(
        1,
        Math.floor(Number(options.page) || 1)
    );

    const per = Math.min(
        100,
        Math.max(1, Math.floor(Number(options.per) || 20))
    );

    const collection = db.collection("events");
    const filter = buildFilter(options);

    const [total, rows] = await Promise.all([
        collection.countDocuments(filter),

        collection.find(filter, {
            projection: {
                name: 1,
                price: 1,
                startsAt: 1,
                seatCount: 1,
                venue: 1
            }
        })
        .sort({ startsAt: 1, _id: 1 })
        .skip((page - 1) * per)
        .limit(per)
        .toArray()
    ]);

    return {
        total,
        page,
        per,
        pages: Math.ceil(total / per),
        rows
    };
}

function collectStages(node, result) {
    if (!node || typeof node !== "object") {
        return;
    }

    if (typeof node.stage === "string") {
        result.add(node.stage);

        if (node.stage === "EXPRESS_IXSCAN") {
            result.add("IXSCAN");
        }
    }

    for (const value of Object.values(node)) {
        collectStages(value, result);
    }
}

export function explainPlan(explanation) {
    const stats = explanation.executionStats;

    const found = new Set();

    collectStages(
        explanation.queryPlanner?.winningPlan,
        found
    );

    const stages = [...found];
    const warnings = [];

    if (!stats) {
        return {
            gradable: false,
            ok: false,
            stages,

            warnings: [
                "executionStats puudub"
            ]
        };
    }

    const examined =
        stats.totalKeysExamined +
        stats.totalDocsExamined;

    const returned = stats.nReturned;

    const ratio = examined /
        Math.max(returned, 1);

    if (stages.includes("COLLSCAN")) {
        warnings.push("COLLSCAN: kogu kollektsioon");
    }

    if (stages.includes("SORT")) {
        warnings.push("SORT: täiendav sortimine");
    }

    if (ratio >= RATIO_LIMIT) {
        warnings.push("Liiga palju vaadatud kirjeid");
    }

    return {
        gradable: true,
        stages,
        examined,
        returned,
        ratio,
        warnings,

        ok: warnings.length === 0
    };
}
