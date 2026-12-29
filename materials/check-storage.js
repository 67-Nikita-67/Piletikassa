import * as S from '../cloud/storage.js';

import {
    makeAdmin,
    makeSignedClient,
    clearAll,
    setStorageRules,
    closeAll,
    outcome
} from './firebase-emulator.js';

import {
    ref,
    uploadBytes,
    deleteObject,
    getDownloadURL
} from 'firebase/storage';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

try {
    await clearAll();

    const admin = makeAdmin();

    await admin.auth.createUser({ uid: 'organizer' });
    await admin.auth.createUser({ uid: 'other' });

    await admin.db.collection('events').doc('s1').set({
        organizerId: 'organizer'
    });

    await admin.db.collection('events').doc('s2').set({
        organizerId: 'other'
    });

    await setStorageRules(S.STORAGE_RULES);

    const organizer = await makeSignedClient(admin, 'organizer');
    const other = await makeSignedClient(admin, 'other');

    const image = new Uint8Array([
        137, 80, 78, 71, 13, 10, 26, 10,
        ...new Array(200).fill(0)
    ]);

    const big = new Uint8Array(3 * 1024 * 1024);

    const rows = [];

    async function test(name, action, expected) {
        const actual = await outcome(action);

        rows.push({ name, expected, actual });

        on(name, actual, expected);
    }

    const cover = S.PATHS.eventImage('s1', 'cover.png');

    await test('Korraldaja', () =>
        uploadBytes(ref(organizer.storage, cover), image, {
            contentType: 'image/png'
        }), 'ALLOWED');

    await test('Teine korraldaja', () =>
        uploadBytes(
            ref(other.storage, 'events/s1/other.png'),
            image,
            { contentType: 'image/png' }
        ), 'DENIED');

    await test('3 MB', () =>
        uploadBytes(
            ref(organizer.storage, 'events/s1/big.png'),
            big,
            { contentType: 'image/png' }
        ), 'DENIED');

    await test('HTML', () =>
        uploadBytes(
            ref(organizer.storage, 'events/s1/demo.html'),
            image,
            { contentType: 'text/html' }
        ), 'DENIED');

    await test('Oma sündmus', () =>
        uploadBytes(
            ref(other.storage, 'events/s2/cover.png'),
            image,
            { contentType: 'image/png' }
        ), 'ALLOWED');

    await test('Võõra kustutamine', () =>
        deleteObject(
            ref(organizer.storage, 'events/s2/cover.png')
        ), 'DENIED');

    await test('Oma kustutamine', () =>
        deleteObject(
            ref(other.storage, 'events/s2/cover.png')
        ), 'ALLOWED');

    await test('Oma kaust', () =>
        uploadBytes(
            ref(other.storage, 'users/other/x.png'),
            image,
            { contentType: 'image/png' }
        ), 'ALLOWED');

    await test('Võõras kaust', () =>
        uploadBytes(
            ref(other.storage, 'users/organizer/x.png'),
            image,
            { contentType: 'image/png' }
        ), 'DENIED');

    await test('Tundmatu tee', () =>
        uploadBytes(
            ref(organizer.storage, 'random/demo.png'),
            image,
            { contentType: 'image/png' }
        ), 'DENIED');

    const uploaded = await S.uploadEventImage(
        organizer.storage,
        {
            eventId: 's1',
            content: image,
            name: 'Minu pilt.PNG',
            type: 'image/png',
            random: 'r7'
        }
    );

    on('Failitee', uploaded.path, 'events/s1/r7.png');
    on('Sisutüüp', uploaded.type, 'image/png');
    on('Allalaadimislink', uploaded.link.includes('token='), true);

    await test('Sisutüüp puudub', () =>
        S.uploadEventImage(organizer.storage, {
            eventId: 's1',
            content: image,
            name: 'demo.png',
            random: 'r8'
        }), 'DENIED');

    console.log('Hoidla reeglid:');
    console.table(rows);

    const link = await getDownloadURL(
        ref(organizer.storage, cover)
    );

    const url = new URL(link);

    if (!['127.0.0.1', 'localhost'].includes(url.hostname)
        || url.port !== '9199') {
        throw new Error('Oodati kohaliku emulaatori linki');
    }

    const response = await fetch(link);

    console.log('Allalaadimislink ilma sisselogimiseta: HTTP',
        response.status);

    on('Token olemas', link.includes('token='), true);
    on('HTTP 200', response.status, 200);

    await response.arrayBuffer();

    const path = S.safePath(
        'other',
        '../../demo.png',
        'abc123'
    );

    console.log('Turvaline failitee:', path);

    on('Uus nimi', path.path, 'users/other/abc123.png');

    on('Algne nimi',
        path.metadata.customMetadata.originalName,
        '../../demo.png');

    on('Tundmatu laiend',
        S.safePath('other', 'demo.exe', 'x').path,
        'users/other/x.bin');

    on('Avalik link', S.pickLinkKind({
        isPublic: true,
        mustExpire: false
    }), 'getDownloadURL');

    on('Aeguv link', S.pickLinkKind({
        isPublic: true,
        mustExpire: true
    }), 'server signed URL');

    console.log('Linkide tüübid:');
    console.table(S.LINK_KIND);

    const cache = [
        'app.a1b2c3d4.js',
        'index.html',
        'logo.png'
    ].map(file => ({
        file,
        header: S.cacheHeader(file)
    }));

    console.log('Cache-Control:');
    console.table(cache);

    on('Räsiga fail', cache[0].header,
        'public, max-age=31536000, immutable');

    on('HTML', cache[1].header, 'no-cache');

    on('Tavaline fail', cache[2].header,
        'public, max-age=3600');

    on('SPA', S.SPA_REWRITE.destination, '/index.html');

    on('Kaks sammu', S.TWO_STEPS.length, 2);

    console.log('Hosting:');
    console.table(S.HOSTING.gets);
    console.table(S.HOSTING.cannotDo);

    await deleteObject(ref(organizer.storage, cover));

    await deleteObject(
        ref(organizer.storage, uploaded.path)
    );

    await deleteObject(
        ref(other.storage, 'users/other/x.png')
    );

} finally {
    await setStorageRules(`
        rules_version = '2';
        service firebase.storage {
            match /b/{bucket}/o {
                match /{allPaths=**} {
                    allow read, write: if false;
                }
            }
        }
    `);

    await closeAll();
}

finish();