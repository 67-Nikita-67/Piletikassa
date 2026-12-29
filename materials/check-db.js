import * as B from '../cloud/db.js';

import {
    makeAdmin,
    makeSignedClient,
    clearAll,
    setRules,
    outcome,
    closeAll
} from './firebase-emulator.js';

import {
    doc,
    setDoc
} from 'firebase/firestore';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const DENY = `
rules_version = '2';
service cloud.firestore {
    match /databases/{db}/documents {
        match /{allPaths=**} {
            allow read, write: if false;
        }
    }
}`;

const OWN_PROFILE = `
rules_version = '2';
service cloud.firestore {
    match /databases/{db}/documents {
        match /users/{uid} {
            allow read, write:
                if request.auth != null
                && request.auth.uid == uid;
        }
    }
}`;

try {
    await clearAll();
    await setRules(OWN_PROFILE);

    const admin = makeAdmin();

    await admin.auth.createUser({ uid: 'k-mari' });
    await admin.auth.createUser({ uid: 'k-jaan' });

    const client = await makeSignedClient(admin, 'k-mari');

    const own = await outcome(() =>
        setDoc(doc(client.db, 'users', 'k-mari'), {
            name: 'Mari'
        })
    );

    const foreign = await outcome(() =>
        setDoc(doc(client.db, 'users', 'k-jaan'), {
            name: 'Demo'
        })
    );

    const adminWrite = await outcome(() =>
        admin.db.collection('users').doc('k-jaan').set({
            name: 'Demo'
        })
    );

    console.log('SAMA kirjutus võõrasse dokumenti:');

    console.table({
        clientOwn: own,
        clientForeign: foreign,
        adminForeign: adminWrite
    });

    on('Oma dokument', own, 'ALLOWED');
    on('Võõras dokument', foreign, 'DENIED');
    on('Admin SDK', adminWrite, 'ALLOWED');

    await admin.db.collection('orders').doc('o1').set({
        userId: 'k-mari',
        eventId: 's1',
        seats: 2,
        cost: 24,
        state: 'pending'
    });

    const guard = B.makeAdminGuard({
        adminDb: admin.db
    });

    const base = {
        collectionName: 'orders',
        id: 'o1'
    };

    const owner = await guard.read({
        ...base,
        askerUid: 'k-mari'
    });

    const stranger = await guard.read({
        ...base,
        askerUid: 'k-jaan'
    });

    const asAdmin = await guard.read({
        ...base,
        askerUid: 'k-jaan',
        askerRole: 'admin'
    });

    const allowed = await guard.modify({
        ...base,
        askerUid: 'k-mari',
        change: { seats: 3 }
    });

    const bulk = await guard.modify({
        ...base,
        askerUid: 'k-mari',
        change: {
            seats: 3,
            cost: 0,
            state: 'paid'
        }
    });

    const strangerModify = await guard.modify({
        ...base,
        askerUid: 'k-jaan',
        change: { seats: 9 }
    });

    console.log('Admin SDK kaitse:');

    console.table({
        owner: owner.code,
        stranger: stranger.code,
        admin: asAdmin.code,
        allowed: allowed.code,
        bulk: bulk.code,
        strangerModify: strangerModify.code
    });

    console.log('Keelatud väljad:', bulk.denied);

    on('Omanik', owner.ok, true);
    on('Omaniku kohad', owner.data.seats, 2);
    on('Võõras', stranger.code, 404);
    on('Admin', asAdmin.ok, true);

    on('Lubatud muudatus', allowed.ok, true);
    on('Massiline omistamine', bulk.code, 400);
    on('Keelatud väljad', bulk.denied, ['cost', 'state']);
    on('Võõras muudatus', strangerModify.code, 404);

    const saved = (
        await admin.db.collection('orders').doc('o1').get()
    ).data();

    on('Kohad', saved.seats, 3);
    on('Hind säilis', saved.cost, 24);
    on('Seis säilis', saved.state, 'pending');

    on('Olematu', (
        await guard.read({
            ...base,
            id: 'missing',
            askerUid: 'k-mari'
        })
    ).code, 404);

    const reads = B.readsPerDay({
        listenerCount: 1,
        docCount: 100,
        changesPerHourPerDoc: 60
    });

    console.log('Lugemised päevas:');

    console.table({
        ...reads,
        quota: 50000,
        fitsSpark: B.fitsSpark(reads.total)
    });

    on('Esimene lugemine', reads.first, 100);
    on('Muutused', reads.updates, 144000);
    on('Kokku', reads.total, 144100);
    on('Kvoot', B.fitsSpark(reads.total), false);
    on('Väike kasutus', B.fitsSpark(1000), true);
    on('Piir', B.fitsSpark(50000), true);

    console.log('Kaks SDK-d:');
    console.table(B.SDK);

    on('Browser', B.suitableSdk({ where: 'browser' }), 'client');
    on('Server', B.suitableSdk({ where: 'server' }), 'admin');
    on('Teenused', B.DOES_IT.length, 5);
    on('Kompromissid', B.PAYS.length, 5);
    on('Varasemad teemad', Object.keys(B.WHERE_IT_WENT).length, 6);
    on('IDOR', B.ADMIN_TRAP.includes('IDOR'), true);

} finally {
    await setRules(DENY);
    await closeAll();
}

finish();