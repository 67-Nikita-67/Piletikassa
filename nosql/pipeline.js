export function citySummary({
    city,
    minPrice
} = {}) {
    const filter = {};

    if (city !== undefined) {
        filter["venue.city"] = city;
    }

    if (minPrice !== undefined) {
        filter.price = {
            $gte: minPrice
        };
    }

    return [
        {
            $match: filter
        },

        {
            $group: {
                _id: "$venue.city",

                eventCount: {
                    $sum: 1
                },

                avgPrice: {
                    $avg: "$price"
                },

                seats: {
                    $sum: "$seatCount"
                }
            }
        },

        {
            $sort: {
                eventCount: -1,
                _id: 1
            }
        },

        {
            $project: {
                _id: 0,
                city: "$_id",
                eventCount: 1,
                seats: 1,

                avgPrice: {
                    $round: ["$avgPrice", 2]
                }
            }
        }
    ];
}

export function orderSummary() {
    return [
        {
            $lookup: {
                from: "tickets",
                localField: "_id",
                foreignField: "eventId",
                as: "tickets"
            }
        },

        {
            $set: {
                sold: {
                    $size: "$tickets"
                }
            }
        },

        {
            $set: {
                free: {
                    $subtract: [
                        "$seatCount",
                        "$sold"
                    ]
                }
            }
        },

        {
            $project: {
                tickets: 0,
                seats: 0
            }
        }
    ];
}

export function adviseSummary({
    timesPerDay,
    accuracyNeed
}) {
    if (
        timesPerDay >= 100 &&
        accuracyNeed === "instant"
    ) {
        return "counter in document";
    }

    return "pipeline";
}

export const BAD_ORDER = [
    {
        $group: {
            _id: "$venue.city",
            eventCount: { $sum: 1 }
        }
    },

    {
        $match: {
            _id: "Tartu"
        }
    }
];

export const GOOD_ORDER = [
    {
        $match: {
            "venue.city": "Tartu"
        }
    },

    {
        $group: {
            _id: "$venue.city",
            eventCount: { $sum: 1 }
        }
    }
];

export function stageNames(pipeline) {
    return pipeline.map(
        stage => Object.keys(stage)[0]
    );
}

export function filterIsFirst(pipeline) {
    const position = stageNames(pipeline)
        .indexOf("$match");

    if (position <= 0) {
        return {
            ok: true,
            reason: "Filter on esimene või puudub"
        };
    }

    return {
        ok: false,

        reason:
            "Filter on " +
            (position + 1) +
            ". etapis"
    };
}

export async function aggregateAsStream(
    db,
    pipeline,
    onRow
) {
    const cursor = db
        .collection("events")
        .aggregate(pipeline);

    let count = 0;

    try {
        for await (const document of cursor) {
            await onRow(document);
            count++;
        }
    } finally {
        await cursor.close();
    }

    return count;
}

export const LIMITS = {
    document: 16 * 1024 * 1024,
    stage: 100 * 1024 * 1024,
    result: "cursor"
};
