import {
    makeMongo,
    fillMongo,
    clearMongo,
    clock
} from "./nosql.js";

import {
    orderSummary
} from "../nosql/pipeline.js";

function strategies(node, result = []) {
    if (node && typeof node === "object") {
        if (typeof node.strategy === "string") {
            result.push(node.strategy);
        }

        for (const value of Object.values(node)) {
            strategies(value, result);
        }
    }

    return result;
}

const { client, db } = await makeMongo();

try {
    await fillMongo(db, 2000);

    const tickets = Array.from(
        { length: 200 },

        (_, i) => ({
            _id: "p" + i,

            eventId:
                "s" +
                String(i * 10).padStart(5, "0")
        })
    );

    await db.collection("tickets")
        .insertMany(tickets);

    async function measure(name) {
        const collection = db.collection("events");

        const explanation = await collection
            .aggregate(orderSummary())
            .explain("executionStats");

        const measured = await clock(() =>
            collection
                .aggregate(orderSummary())
                .toArray()
        );

        return {
            kind: name,

            strategy:
                strategies(explanation).join(", ") ||
                "not reported",

            rows: measured.result.length,

            sold: measured.result.reduce(
                (sum, row) => sum + row.sold,
                0
            ),

            ms: measured.ms
        };
    }

    const without = await measure("Ilma indeksita");

    await db.collection("tickets").createIndex({
        eventId: 1
    });

    const withIndex = await measure("Indeksiga");

    console.table([without, withIndex]);

} finally {
    await clearMongo(db);
    await client.close();
}
