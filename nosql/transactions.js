import {
    setTimeout as sleep
} from "node:timers/promises";

export async function buyWRONG(
    db,
    { eventId, row, number, userId }
) {
    const collection = db.collection("events");

    const event = await collection.findOne({
        _id: eventId
    });

    const seat = event?.seats.find(
        item =>
            item.row === row &&
            item.number === number
    );

    if (!seat || seat.sold) {
        return {
            ok: false,
            reason: "koht on müüdud"
        };
    }

    // Tahtlikult vale lahendus võidujooksu katses.
    await sleep(30);

    await collection.updateOne(
        {
            _id: eventId,

            seats: {
                $elemMatch: {
                    row,
                    number
                }
            }
        },

        {
            $set: {
                "seats.$.sold": true,
                "seats.$.userId": userId
            },

            $inc: {
                soldTotal: 1
            }
        }
    );

    return {
        ok: true
    };
}

export async function buySeat(
    db,
    { eventId, row, number, userId },
    session
) {
    const result = await db
        .collection("events")
        .updateOne(
            {
                _id: eventId,

                seats: {
                    $elemMatch: {
                        row,
                        number,
                        sold: false
                    }
                }
            },

            {
                $set: {
                    "seats.$.sold": true,
                    "seats.$.userId": userId
                },

                $inc: {
                    soldTotal: 1
                }
            },

            session ? { session } : {}
        );

    if (result.modifiedCount !== 1) {
        return {
            ok: false,
            reason: "koht on müüdud"
        };
    }

    return {
        ok: true
    };
}

class SeatUnavailable extends Error {}

export async function buyInTwoPlaces(
    client,
    db,
    { eventId, seats, userId }
) {
    const session = client.startSession();

    try {
        return await session.withTransaction(
            async () => {
                for (const seat of seats) {
                    const result = await buySeat(
                        db,

                        {
                            eventId,
                            row: seat.row,
                            number: seat.number,
                            userId
                        },

                        session
                    );

                    if (!result.ok) {
                        throw new SeatUnavailable(
                            result.reason
                        );
                    }
                }

                const order = await db
                    .collection("orders")
                    .insertOne(
                        {
                            eventId,
                            userId,
                            seats,
                            createdAt: new Date()
                        },
                        { session }
                    );

                return {
                    ok: true,

                    orderId: String(
                        order.insertedId
                    )
                };
            }
        );

    } catch (error) {
        if (error instanceof SeatUnavailable) {
            return {
                ok: false,
                reason: error.message
            };
        }

        throw error;

    } finally {
        await session.endSession();
    }
}

export async function batchUpdate(db, items) {
    if (!items.length) {
        return {
            match: 0,
            modified: 0,
            errors: 0
        };
    }

    const operations = items.map(item => ({
        updateOne: {
            filter: {
                _id: item.id
            },

            update: {
                $set: item.set
            }
        }
    }));

    try {
        const result = await db
            .collection("events")
            .bulkWrite(operations, {
                ordered: false
            });

        return {
            match: result.matchedCount,
            modified: result.modifiedCount,
            errors: 0
        };

    } catch (error) {
        if (!error.result) {
            throw error;
        }

        return {
            match: error.result.matchedCount,
            modified: error.result.modifiedCount,
            errors: error.writeErrors?.length ?? 1
        };
    }
}

export const BATCH_VS_TX = {
    batch: {
        atomic: "Ühe dokumendi kaupa",
        rollback: "EI OLE",
        partial: "Jah",
        speed: "Vähem võrgupäringuid",
        error: "Osa kirjutamisi võib alles jääda",
        purpose: "Paljude dokumentide töötlemine"
    },

    transaction: {
        atomic: "Kõik või mitte midagi",
        rollback: "OLEMAS",
        partial: "Ei",
        speed: "Suurem üldkulu",
        error: "Tehing tühistatakse",
        purpose: "Omavahel seotud muudatused"
    }
};

export const CAP = {
    C: "Consistency ehk kooskõla",

    A: "Availability ehk kättesaadavus",

    P: "Partition tolerance EI OLE valik"
};

export function allowsEventual({
    what,
    lagOk
}) {
    if (
        what === "free seats" ||
        what === "orders" ||
        what === "payments"
    ) {
        return {
            allows: false,
            reason: "Nende andmete põhjal tehakse OTSUS"
        };
    }

    return {
        allows: Boolean(lagOk),

        reason: lagOk
            ? "Väike viivitus on lubatud"
            : "Vajalik on värske tulemus"
    };
}
