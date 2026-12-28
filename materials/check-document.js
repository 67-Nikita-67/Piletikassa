import * as D from "../nosql/document.js";

import {
    createCheck
} from "./c10-check.js";

const { on, finish } = createCheck();

on("Neli perekonda",
    Object.keys(D.FAMILIES).length, 4);

for (const family of Object.values(D.FAMILIES)) {
    on("Perekonna kirjeldus",
        [family.example, family.fits, family.bad_for]
            .every(value =>
                typeof value === "string" &&
                value.length > 10
            ),
        true
    );
}

on("Dokumendi piirang",
    D.FAMILIES.document.bad_for.includes("mitmele"),
    true);

on("Võti-väärtus piirang",
    D.FAMILIES.key_value.bad_for.includes("päring"),
    true);

const event = {
    id: "s1",
    name: "Sügiskontsert",
    startsAt: "2026-10-04T19:00:00Z",
    price: 24,
    venueId: "t1",
    venueName: "Vanemuine",
    venueCity: "Tartu"
};

const seats = Array.from(
    { length: 12 },
    (_, i) => ({
        id: "k" + i,
        row: Math.floor(i / 4) + 1,
        number: i % 4 + 1,
        sold: i < 3
    })
);

const norm = D.normalized(event, seats);
const denorm = D.denormalized(event, seats);

on("Normaliseeritud",
    Object.keys(norm).sort(),
    ["events", "seats"]);

on("Denormaliseeritud",
    Object.keys(denorm),
    ["events"]);

on("Kohtade arv",
    [
        norm.seats.length,
        denorm.events[0].seats.length
    ],
    [12, 12]);

on("Saali koopia",
    denorm.events[0].venue,
    {
        name: "Vanemuine",
        city: "Tartu"
    });

on("Saali viide",
    [
        norm.events[0].venueId,
        norm.events[0].venue
    ],
    ["t1", undefined]);

on("Üks kollektsioon",
    Object.keys(denorm).length,
    1);

console.table({
    normalized: Object.keys(norm).length,
    denormalized: Object.keys(denorm).length
});

const hall = D.duplicationCost({
    copies: 2000,
    changesPerDay: 1,
    readsPerDay: 50000
});

const free = D.duplicationCost({
    copies: 1,
    changesPerDay: 5000,
    readsPerDay: 3000
});

console.log("Dubleerimise hind:");

console.table({
    hall,
    free
});

on("Saali koopia tasub",
    hall.worth, true);

on("Vabade kohtade koopia ei tasu",
    free.worth, false);

on("Põhjendus",
    typeof hall.reason, "string");

on("16 MB",
    D.DOC_LIMIT,
    16 * 1024 * 1024);

on("Väike dokument",
    D.checkSize(denorm.events[0]).fits,
    true);

const comment = {
    user: "user@piletikassa.ee",
    createdAt: "2026-10-04T20:11:00Z",
    text: "Väga hea kontsert, aga saal oli külm."
};

const bytes = D.checkSize(comment).bytes;

const fits = Math.floor(
    D.DOC_LIMIT / bytes
);

console.log("Üks kommentaar:", bytes, "B");
console.log("Mahub umbes:", fits);

on("Kommentaaride arv",
    fits > 1000 && fits < 500000,
    true);

const big = {
    comments: Array.from(
        { length: fits + 1000 },
        () => comment
    )
};

on("Liiga suur dokument",
    D.checkSize(big).fits,
    false);

on("Kasvav massiiv",
    D.growingArray({
        name: "comments",
        growsPerDay: 50,
        bounded: false
    }).advice,
    "own collection");

on("Piiratud massiiv",
    D.growingArray({
        name: "seats",
        growsPerDay: 0,
        bounded: true
    }).advice,
    "can nest");

const choices = [
    {
        name: "seats",
        input: {
            readTogether: true,
            childrenAvg: 12,
            childrenGrow: false
        },
        expected: "nested"
    },

    {
        name: "comments",
        input: {
            readTogether: true,
            childrenAvg: 12,
            childrenGrow: true
        },
        expected: "reference"
    },

    {
        name: "queriedAlone",
        input: {
            readTogether: true,
            childrenAvg: 5,
            childrenGrow: false,
            childrenQueriedAlone: true
        },
        expected: "reference"
    },

    {
        name: "manyChildren",
        input: {
            readTogether: true,
            childrenAvg: 500,
            childrenGrow: false
        },
        expected: "reference"
    }
];

console.table(
    choices.map(item => ({
        name: item.name,
        shape: D.pickShape(item.input)
    }))
);

for (const item of choices) {
    on(item.name,
        D.pickShape(item.input),
        item.expected);
}

finish();
