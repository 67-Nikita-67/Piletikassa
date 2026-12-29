import * as F from '../cloud/functions.js';

import {
    makeAdmin,
    clearAll,
    closeAll
} from './firebase-emulator.js';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

try {
    await clearAll();

    const admin = makeAdmin();

    await admin.db.collection('events').doc('s1').set({
        changedSeats: 0
    });

    let connections = 0;

    function connect() {
        connections++;

        return admin.db;
    }

    const instanceA = F.makeTrigger({ connect });
    const instanceB = F.makeTrigger({ connect });

    on('Laisk ühendus', connections, 0);

    const event1 = {
        eventId: 'e1',

        data: {
            eventId: 's1',
            seats: 2
        }
    };

    const event2 = {
        eventId: 'e2',

        data: {
            eventId: 's1',
            seats: 3
        }
    };

    const first = await instanceA(event1);
    const second = await instanceA(event1);
    const third = await instanceB(event1);

    const parallel = await Promise.all([
        instanceA(event2),
        instanceB(event2)
    ]);

    const eventState = (
        await admin.db.collection('events').doc('s1').get()
    ).data();

    const markers = (
        await admin.db.collection(F.MARKERS).get()
    ).size;

    console.log('Päästiku viis käivitust:');

    console.table([
        { call: 1, instance: 'A', ...first },
        { call: 2, instance: 'A', ...second },
        { call: 3, instance: 'B', ...third },
        { call: 4, instance: 'A', ...parallel[0] },
        { call: 5, instance: 'B', ...parallel[1] }
    ]);

    console.log('Tulemus:');

    console.table({
        calls: 5,
        events: 2,
        withoutProtection: 12,
        changedSeats: eventState.changedSeats,
        markers,
        connections
    });

    on('Esimene', first.done, true);
    on('Kordus', second.done, false);
    on('Korduse põhjus', second.reason, 'juba nähtud');
    on('Teine isend', third.done, false);

    on('Paralleelne', parallel.filter(
        result => result.done
    ).length, 1);

    on('Loendur', eventState.changedSeats, 5);
    on('Märkide arv', markers, 2);
    on('Ühenduste arv', connections, 2);

    let failed = false;

    try {
        await F.applyOnce(admin.db, 'failed-event', async tx => {
            tx.set(
                admin.db.collection('events').doc('failed'),
                { changedSeats: 99 }
            );

            await new Promise(resolve => setTimeout(resolve, 20));

            throw new Error('Töö kukkus');
        });

    } catch {
        failed = true;
    }

    const failedMarker = await admin.db.collection(F.MARKERS)
        .doc('failed-event').get();

    const failedDocument = await admin.db.collection('events')
        .doc('failed').get();

    console.log('Tehingu vea kontroll:');

    console.table({
        failed,
        markerExists: failedMarker.exists,
        documentExists: failedDocument.exists
    });

    on('Töö kukkus', failed, true);
    on('Märki ei jäänud', failedMarker.exists, false);
    on('Dokumenti ei jäänud', failedDocument.exists, false);

    const retry = await F.applyOnce(
        admin.db,
        'failed-event',
        () => {}
    );

    on('Uus katse', retry, true);

    const same = F.isCycle({
        triggerPath: 'events/{id}',
        writePath: 'events/{id}'
    });

    const separate = F.isCycle({
        triggerPath: 'orders/{id}',
        writePath: 'events/{id}'
    });

    const nested = F.isCycle({
        triggerPath: 'events/{id}/seats/{seatId}',
        writePath: 'events/s1/seats/r1'
    });

    console.log('Tsükli kontroll:');

    console.table({
        sameCollection: same.cycle,
        differentCollection: separate.cycle,
        nestedCollection: nested.cycle
    });

    on('Sama tee', same.cycle, true);
    on('Erinevad teed', separate.cycle, false);
    on('Alamkollektsioon', nested.cycle, true);

    let blocked = false;

    try {
        F.makeTrigger({
            connect,
            listens: 'events',
            writes: 'events'
        });
    } catch {
        blocked = true;
    }

    on('Tsükliline päästik keelatud', blocked, true);

    const config = F.makeFirebaseJson();

    console.log('Emulaatorite pordid:');
    console.table(F.EMULATORS);

    on('Kuus emulaatorit',
        Object.keys(F.EMULATORS).length, 6);

    on('Auth port', config.emulators.auth.port, 9099);
    on('Firestore port', config.emulators.firestore.port, 8085);
    on('Storage port', config.emulators.storage.port, 9199);
    on('Functions port', config.emulators.functions.port, 5001);
    on('Hosting port', config.emulators.hosting.port, 5000);

    on('Firestore rules', config.firestore.rules, 'firestore.rules');
    on('Storage rules', config.storage.rules, 'storage.rules');
    on('Functions source', config.functions[0].source, 'functions');
    on('SPA', config.hosting.rewrites[0].destination, '/index.html');

    console.log('Emulaatori erinevused:');

    console.table(F.EMULATOR_DIFFERS);

    on('Kolm erinevust', F.EMULATOR_DIFFERS.length, 3);

    console.log('Firebase konfiguratsioon:');

    console.log(JSON.stringify(config, null, 2));

} finally {
    await closeAll();
}

finish();