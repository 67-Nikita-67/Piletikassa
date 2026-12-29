import * as R from '../cloud/rules.js';

import {
    makeAdmin,
    makeClient,
    makeSignedClient,
    clearAll,
    setRules,
    closeAll,
    outcome
} from './firebase-emulator.js';

import { signInAnonymously } from 'firebase/auth';

import {
    doc,
    setDoc,
    getDocFromServer,
    getDocsFromServer,
    collection
} from 'firebase/firestore';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(condition) {
    const end = Date.now() + 10000;

    while (!condition() && Date.now() < end) {
        await sleep(50);
    }

    if (!condition()) {
        throw new Error('Kuulaja ei saanud teadet');
    }
}

let stop;
let stopForeign;

try {
    await clearAll();

    const admin = makeAdmin();

    for (const uid of ['owner', 'other', 'admin']) {
        await admin.auth.createUser({ uid });
    }

    await admin.auth.setCustomUserClaims('admin', {
        role: 'admin'
    });

    const owner = await makeSignedClient(admin, 'owner');
    const other = await makeSignedClient(admin, 'other');
    const elevated = await makeSignedClient(admin, 'admin');

    const unsigned = makeClient();
    const anonymous = makeClient();

    await signInAnonymously(anonymous.auth);

    await setRules(R.ALL_ALLOWED);

    const publicRead = await outcome(() =>
        getDocFromServer(doc(unsigned.db, 'users', 'owner'))
    );

    const publicWrite = await outcome(() =>
        setDoc(doc(unsigned.db, 'users', 'owner'), {
            name: 'Demo'
        })
    );

    await setRules(R.ONLY_SIGNED_IN);

    const anonWrite = await outcome(() =>
        setDoc(doc(anonymous.db, 'users', 'owner'), {
            name: 'Anonymous demo'
        })
    );

    console.log('Valed reeglid:');

    console.table({
        publicRead,
        publicWrite,
        anonWrite
    });

    on('Avalik lugemine', publicRead, 'ALLOWED');
    on('Avalik kirjutamine', publicWrite, 'ALLOWED');
    on('Anon kirjutamine', anonWrite, 'ALLOWED');

    on('Sisse logimata', await outcome(() =>
        setDoc(doc(unsigned.db, 'users', 'owner'), {
            name: 'Demo'
        })
    ), 'DENIED');

    await setRules(R.TICKETS);

    const tests = [];

    async function test(name, action, expected) {
        const actual = await outcome(action);

        tests.push({
            name,
            expected,
            actual
        });

        on(name, actual, expected);
    }

    await test('Oma profiil', () =>
        setDoc(doc(owner.db, 'users', 'owner'), {
            name: 'Owner'
        }), 'ALLOWED');

    await test('Võõras profiil', () =>
        setDoc(doc(other.db, 'users', 'owner'), {
            name: 'Demo'
        }), 'DENIED');

    await test('Anon võõras profiil', () =>
        setDoc(doc(anonymous.db, 'users', 'owner'), {
            name: 'Demo'
        }), 'DENIED');

    await test('Oma sündmus', () =>
        setDoc(doc(owner.db, 'events', 's1'), {
            name: 'Kontsert',
            organizerId: 'owner'
        }), 'ALLOWED');

    await test('Vale korraldaja', () =>
        setDoc(doc(other.db, 'events', 's2'), {
            name: 'Demo',
            organizerId: 'owner'
        }), 'DENIED');

    await test('Võõras sündmus', () =>
        setDoc(doc(other.db, 'events', 's1'), {
            name: 'Demo',
            organizerId: 'other'
        }), 'DENIED');

    await test('Avalik sündmus', () =>
        getDocFromServer(doc(unsigned.db, 'events', 's1')),
        'ALLOWED');

    await test('Süsteemihaldur', () =>
        setDoc(doc(elevated.db, 'events', 's1'), {
            name: 'Kontsert 2',
            organizerId: 'owner'
        }), 'ALLOWED');

    await test('Oma koht', () =>
        setDoc(doc(owner.db, 'events/s1/seats', 'r1n1'), {
            number: 1
        }), 'ALLOWED');

    await test('Võõras koht', () =>
        setDoc(doc(other.db, 'events/s1/seats', 'r1n2'), {
            number: 2
        }), 'DENIED');

    await test('Oma ost', () =>
        setDoc(doc(owner.db, 'orders', 'o1'), {
            userId: 'owner',
            seats: 1,
            state: 'pending'
        }), 'ALLOWED');

    await test('Ostu muutmine', () =>
        setDoc(doc(owner.db, 'orders', 'o1'), {
            userId: 'owner',
            seats: 2
        }), 'DENIED');

    await test('Võõras ost', () =>
        getDocFromServer(doc(other.db, 'orders', 'o1')),
        'DENIED');

    console.log('Turvareeglite katsed:');
    console.table(tests);

    await admin.db.collection('orders').doc('o2').set({
        userId: 'other',
        seats: 1,
        state: 'pending'
    });

    const allOrders = await outcome(() =>
        getDocsFromServer(collection(owner.db, 'orders'))
    );

    const layer = R.makeDataLayer(owner.db, {
        userId: 'owner'
    });

    const ownOrders = await layer.myOrders();

    console.log('Päringu kontroll:');

    console.table({
        allOrders,
        ownOrders: 'ALLOWED',
        ownCount: ownOrders.length
    });

    on('Kõik ostud', allOrders, 'DENIED');
    on('Oma ostude arv', ownOrders.length, 1);

    on('Filtrita', R.queryMatchesRule({
        collectionName: 'orders',
        userId: 'owner'
    }).ok, false);

    on('Filtriga', R.queryMatchesRule({
        collectionName: 'orders',
        userId: 'owner',
        filters: [
            { field: 'userId', op: '==', value: 'owner' }
        ]
    }).ok, true);

    const cases = R.testCases({
        path: 'users/owner',
        ownerUid: 'owner',
        foreignUid: 'other'
    });

    console.log('Testijuhud:');
    console.table(cases);

    on('Juhtumeid', cases.length, 5);

    on('Keelatud juhud', cases.filter(
        row => row.expected === 'DENIED'
    ).length, 3);

    const untouched = R.uncoveredBlocks(
        R.TICKETS,
        ['/users/{uid}']
    );

    console.log('Katmata plokid:', untouched);

    on('Katmata plokid', untouched.length, 3);

    on('Kõik kaetud', R.uncoveredBlocks(
        R.TICKETS,
        [
            '/users/owner',
            '/orders/o1',
            '/events/s1',
            '/events/s1/seats/r1n1'
        ]
    ).length, 0);

    const messages = [];

    stop = layer.listenMyOrders(message => {
        messages.push(message);
    });

    await waitFor(() =>
        messages.some(item =>
            !item.err && item.all.length === 1
        )
    );

    const first = messages.find(item =>
        !item.err && item.all.length === 1
    );

    on('Esimene muutus', first.changeCount, 1);
    on('FromCache', typeof first.fromCache, 'boolean');

    const foreignMessages = [];

    stopForeign = R.makeDataLayer(owner.db, {
        userId: 'other'
    }).listenMyOrders(message => {
        foreignMessages.push(message);
    });

    await waitFor(() =>
        foreignMessages.some(item => item.err)
    );

    const foreignError = foreignMessages.find(item => item.err);

    on('Kuulaja veatee', foreignError.err, 'permission-denied');

    stopForeign();

    await layer.buy('s1', 2);

    await waitFor(() =>
        messages.some(item =>
            !item.err && item.all.length === 2
        )
    );

    const updated = messages.find(item =>
        !item.err && item.all.length === 2
    );

    on('Uus muutus', updated.changeCount, 1);

    stop();

    const before = messages.length;

    await layer.buy('s1', 1);

    await sleep(800);

    const after = messages.length;

    console.log('Kuulaja:');

    console.table({
        initialDocuments: first.all.length,
        initialChanges: first.changeCount,
        afterPurchase: updated.all.length,
        purchaseChanges: updated.changeCount,
        newMessagesAfterStop: after - before,
        foreignError: foreignError.err
    });

    on('Pärast lõpetamist', after - before, 0);
    on('Ostud säilisid', (await layer.myOrders()).length, 3);

} finally {
    stop?.();
    stopForeign?.();

    await setRules(`
        rules_version = '2';
        service cloud.firestore {
            match /databases/{db}/documents {
                match /{allPaths=**} {
                    allow read, write: if false;
                }
            }
        }
    `);

    await closeAll();
}

finish();