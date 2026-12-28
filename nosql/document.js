export const DOC_LIMIT = 16 * 1024 * 1024;

export const FAMILIES = {
    document: {
        example: "MongoDB ja Firestore",
        fits: "Pesastatud andmed ja erineva kujuga dokumendid",
        bad_for: "Keerulised palju-mitmele seosed"
    },

    key_value: {
        example: "Redis ja võtme-väärtuse hoidlad",
        fits: "Vahemälu, sessioonid ja kiired loendurid",
        bad_for: "Keerulised päringud mitme välja järgi"
    },

    column: {
        example: "Apache Cassandra",
        fits: "Suured andmehulgad ja sagedased kirjutamised",
        bad_for: "Keerulised seosed ja juhuslikud päringud"
    },

    graph: {
        example: "Neo4j graafiandmebaas",
        fits: "Omavahel seotud objektid ja võrgustikud",
        bad_for: "Lihtne võtme järgi andmete salvestamine"
    }
};

export function normalized(event, seats) {
    return {
        events: [
            {
                ...event,
                seatCount: seats.length
            }
        ],

        seats: seats.map(seat => ({
            ...seat,
            eventId: event.id
        }))
    };
}

export function denormalized(event, seats) {
    const {
        venueId,
        venueName,
        venueCity,
        ...rest
    } = event;

    return {
        events: [
            {
                ...rest,

                venue: {
                    name: venueName,
                    city: venueCity
                },

                seatCount: seats.length,

                seats: seats.map(seat => ({
                    ...seat
                }))
            }
        ]
    };
}

export function duplicationCost({
    copies,
    changesPerDay,
    readsPerDay
}) {
    const writes = copies * changesPerDay;
    const savedReads = readsPerDay;
    const worth = savedReads > writes;

    return {
        writes,
        savedReads,
        worth,

        reason: worth
            ? "Koopia säästab rohkem lugemisi"
            : "Muudatusi on liiga palju, kasuta viidet"
    };
}

export function checkSize(document) {
    const bytes = Buffer.byteLength(
        JSON.stringify(document),
        "utf8"
    );

    return {
        bytes,
        limit: DOC_LIMIT,
        fits: bytes <= DOC_LIMIT
    };
}

export function growingArray({
    name,
    growsPerDay,
    bounded
}) {
    return {
        name,
        growsPerDay,

        advice: bounded
            ? "can nest"
            : "own collection",

        reason: bounded
            ? "Massiivi suurus on piiratud"
            : "Massiiv võib piiramatult kasvada"
    };
}

export function pickShape({
    readTogether = false,
    childrenAvg = 0,
    childrenGrow = false,
    childrenQueriedAlone = false
} = {}) {
    if (
        childrenGrow ||
        childrenQueriedAlone ||
        childrenAvg > 100 ||
        !readTogether
    ) {
        return "reference";
    }

    return "nested";
}
