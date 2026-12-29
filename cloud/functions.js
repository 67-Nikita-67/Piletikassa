import { FieldValue } from 'firebase-admin/firestore';

import {
    EMULATORS,
    KNOWN_DIFFERS,
    servicesFor
} from '../materials/functions-base.js';

import {
    SPA_REWRITE
} from '../materials/spa-rewrite.js';

export {
    COUNTER,
    CONNECTION_PLACE,
    BLAZE,
    EMULATORS
} from '../materials/functions-base.js';

export const TRIGGERS = {
    http: {
        starts: 'HTTP päring',

        fits: 'Töö, mida klient EI SAA ise teha',

        badFor: 'Pidev server ja lisatasu pikkade päringute eest'
    },

    firestore: {
        starts: 'Dokumendi muutus',

        fits: 'Loendurid ja taustatöö',

        badFor: 'Kirjutuse eelnev kontroll'
    }
};

export const TRIGGER_LIMIT =
    'Päästik käivitub PÄRAST kirjutust; ennetamine on reeglite töö';

export const MARKERS = 'functionMarkers';

export const COLD_START = {
    meaning: 'Uus funktsiooni isend peab alustama nullist',

    increases: [
        'Suur sõltuvuste arv',
        'Ühenduste loomine',
        'Raske mooduli laadimine'
    ]
};

export const EMULATOR_DIFFERS = [
    ...KNOWN_DIFFERS,

    'Külmkäivitus: kohaliku isendi korduskasutus ei mõõda pilve tegelikku käivitusaega'
];

export const DATA = {
    exportCmd: 'firebase emulators:export ./emulator-data',

    importCmd: 'firebase emulators:start --import=./emulator-data'
};

export function isCycle({
    triggerPath,
    writePath
}) {
    const a = triggerPath.split('/').filter(Boolean);
    const b = writePath.split('/').filter(Boolean);

    const wildcard = value => /^\{[^}]+\}$/.test(value);

    const cycle = a.length === b.length
        && a.every((part, index) =>
            part === b[index]
            || wildcard(part)
            || wildcard(b[index])
        );

    return {
        cycle,

        reason: cycle
            ? 'LÕPUTU TSÜKKEL'
            : null
    };
}

export async function applyOnce(db, eventId, work) {
    if (typeof eventId !== 'string'
        || !eventId
        || eventId.includes('/')) {
        throw new Error('Vigane sündmuse ID');
    }

    const marker = db.collection(MARKERS).doc(eventId);

    return db.runTransaction(async tx => {
        const snapshot = await tx.get(marker);

        if (snapshot.exists) {
            return false;
        }

        await work(tx);

        tx.create(marker, {
            eventId,
            createdAt: FieldValue.serverTimestamp()
        });

        return true;
    });
}

export function makeTrigger({
    connect,
    listens = 'orders',
    writes = 'events'
}) {
    const cycle = isCycle({
        triggerPath: listens,
        writePath: writes
    });

    if (cycle.cycle) {
        throw new Error(cycle.reason);
    }

    let connection = null;

    return async function handleEvent(event) {
        const data = event.data;

        if (
            !data
            || typeof data.eventId !== 'string'
            || !data.eventId
            || data.eventId.includes('/')
            || !Number.isInteger(data.seats)
            || data.seats < 1
        ) {
            throw new Error('Vigane sündmuse sisu');
        }

        if (!connection) {
            connection = Promise.resolve().then(connect);
        }

        const db = await connection;

        const done = await applyOnce(
            db,
            event.eventId,

            async tx => {
                const target = db.collection('events')
                    .doc(data.eventId);

                tx.set(
                    target,
                    {
                        changedSeats: FieldValue.increment(data.seats)
                    },
                    { merge: true }
                );
            }
        );

        return {
            done,

            reason: done
                ? 'tehtud'
                : 'juba nähtud'
        };
    };
}

export function makeFirebaseJson() {
    const config = servicesFor();

    const emulators = Object.fromEntries(
        Object.entries(EMULATORS).map(([name, port]) => [
            name,
            {
                host: '127.0.0.1',
                port
            }
        ])
    );

    return {
        ...config,

        hosting: {
            ...config.hosting,
            rewrites: [SPA_REWRITE]
        },

        emulators: {
            ...emulators,
            ui: {
                ...emulators.ui,
                enabled: false
            },
            singleProjectMode: true
        }
    };
}