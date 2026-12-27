import * as F from '../server/files.js';
import { createCheck } from './c08-check.js';

const { on, finish } = createCheck();

const B = (...bytes) => Buffer.from(bytes);

const JPEG = Buffer.concat([
    B(255, 216, 255),
    Buffer.alloc(50)
]);

const PNG = Buffer.concat([
    B(137, 80, 78, 71, 13, 10, 26, 10),
    Buffer.alloc(50)
]);

const PDF = Buffer.concat([
    Buffer.from('%PDF-1.7'),
    Buffer.alloc(50)
]);

const WEBP = Buffer.concat([
    Buffer.from('RIFF'),
    B(0, 0, 0, 0),
    Buffer.from('WEBP'),
    Buffer.alloc(50)
]);

const JUNK = Buffer.from('see ei ole pilt');

on('JPEG', F.detectType(JPEG), 'image/jpeg');
on('PNG', F.detectType(PNG), 'image/png');
on('PDF', F.detectType(PDF), 'application/pdf');
on('WEBP', F.detectType(WEBP), 'image/webp');
on('Tundmatu', F.detectType(JUNK), null);

on(
    'WAV ei ole WEBP',
    F.detectType(
        Buffer.concat([
            Buffer.from('RIFF'),
            B(0, 0, 0, 0),
            Buffer.from('WAVE')
        ])
    ),
    null
);

on(
    'Korrektne PNG',
    F.checkFile({
        claimedType: 'image/png',
        content: PNG
    }).ok,
    true
);

on(
    'Vigane tüüp',
    F.checkFile({
        claimedType: 'image/png',
        content: PDF
    }).errors[0].includes('ei klapi'),
    true
);

on(
    'Tundmatu sisu',
    F.checkFile({ content: JUNK }).errors[0].includes('tundmatu'),
    true
);

on(
    'Tühi fail',
    F.checkFile({ content: Buffer.alloc(0) }).errors.includes('fail on tühi'),
    true
);

on(
    'Liiga suur fail',
    F.checkFile({ content: PNG, maxBytes: 10 }).ok,
    false
);

on(
    'Tegelik tüüp',
    F.checkFile({ content: JPEG }).actual,
    'image/jpeg'
);

on(
    'Vigane laiend',
    F.checkFile({
        claimedType: 'image/png',
        fileName: 'x.jpg',
        content: PNG
    }).ok,
    false
);

on(
    'JPEG laiend',
    F.checkFile({
        claimedType: 'image/jpeg',
        fileName: 'foto.JPEG',
        content: JPEG
    }).ok,
    true
);

const n1 = F.safeName('../../etc/passwd', {
    type: 'image/png'
});

on('Ohutu salvestusnimi', n1.storedName.includes('..'), false);
on('Ohutu kuvanimi', n1.displayName.includes('/'), false);
on('UUID', /^[0-9a-f-]{36}\.png$/.test(n1.storedName), true);

const n2 = F.safeName('pilt.jpg.php', {
    type: 'image/jpeg'
});

on('Õige laiend', n2.storedName.endsWith('.jpg'), true);
on('Algne nimi', n2.displayName, 'pilt.jpg.php');

on(
    'Jutumärk eemaldatud',
    F.safeName('a"b.png', {
        type: 'image/png'
    }).displayName.includes('"'),
    false
);

on('Tühi nimi', F.safeName('', {}).displayName, 'file');

on(
    'Erinevad nimed',
    F.safeName('x.png', { type: 'image/png' }).storedName !==
    F.safeName('x.png', { type: 'image/png' }).storedName,
    true
);

const publicFile = { isPublic: true };
const privateFile = { isPublic: false, owner: 1 };

const publicAccess = F.accessDecision({
    file: publicFile,
    user: null
});

on('Avalik fail', publicAccess.allow, true);
on('Avalik cache', publicAccess.cache.includes('immutable'), true);

const anonymous = F.accessDecision({
    file: privateFile,
    user: null
});

on('Anonüümne kasutaja', anonymous.code, 401);

const stranger = F.accessDecision({
    file: privateFile,
    user: { id: 2, role: 'buyer' }
});

on('Võõras kasutaja', stranger.code, 403);

const owner = F.accessDecision({
    file: privateFile,
    user: { id: 1 }
});

on('Omanik', owner.allow, true);

on(
    'Korraldaja',
    F.accessDecision({
        file: privateFile,
        user: { id: 2, role: 'organizer' }
    }).allow,
    true
);

on('Kaitstud cache', owner.cache, 'private, no-store');

const stores = {
    oneInstanceSmall: F.suggestStore({
        instances: 1,
        fileSizeMb: 2
    }),

    manyInstances: F.suggestStore({
        instances: 3,
        fileSizeMb: 2
    }),

    bigFile: F.suggestStore({
        instances: 1,
        fileSizeMb: 50
    }),

    transactionTiny: F.suggestStore({
        instances: 1,
        fileSizeMb: 0.1,
        needsTransaction: true
    })
};

on('Üks server', stores.oneInstanceSmall, 'filesystem');
on('Mitu serverit', stores.manyInstances, 'object_store');
on('Suur fail', stores.bigFile, 'object_store');
on('Tehing', stores.transactionTiny, 'database');

on(
    'Otse hoidlast',
    F.STORES.object_store.download,
    'otse hoidlast'
);

console.log('Failide allkirjad:');

console.table({
    JPEG: F.detectType(JPEG),
    PNG: F.detectType(PNG),
    PDF: F.detectType(PDF),
    WEBP: F.detectType(WEBP),
    JUNK: F.detectType(JUNK)
});

console.log('Turvalised failinimed:', n1, n2);

console.table({
    public: publicAccess.code,
    anonymous: anonymous.code,
    stranger: stranger.code,
    owner: owner.code
});

console.log('Hoidla valik:');
console.table(stores);

finish();