import { randomBytes } from 'node:crypto';

import { createCheck } from './c12-check.js';

import {
    makeService,
    sasLink,
    ENDPOINT,
    CONNECTION_STRING
} from './azurite.js';

import * as B from '../cloud/blob.js';

const { on, finish } = createCheck();

const service = makeService();

const prefix =
    'trial-c14-' +
    randomBytes(4).toString('hex');

const privateBox = service.getContainerClient(
    `${prefix}-private`
);

const publicBox = service.getContainerClient(
    `${prefix}-public`
);

const listingBox = service.getContainerClient(
    `${prefix}-listing`
);

const created = [];

async function createBox(box, options = {}) {
    await box.create(options);

    created.push(box);

    const text = 'PILETIKASSA';

    await box
        .getBlockBlobClient('ticket.txt')
        .upload(text, Buffer.byteLength(text));
}

async function status(url, options = {}) {
    const response = await fetch(url, options);

    await response.arrayBuffer();

    return response.status;
}

try {
    await createBox(privateBox);

    await createBox(publicBox, {
        access: 'blob'
    });

    await createBox(listingBox, {
        access: 'container'
    });

    const access = {
        privateRead: await status(
            `${ENDPOINT}/${privateBox.containerName}/ticket.txt`
        ),

        publicRead: await status(
            `${ENDPOINT}/${publicBox.containerName}/ticket.txt`
        ),

        publicListing: await status(
            `${ENDPOINT}/${publicBox.containerName}?restype=container&comp=list`
        ),

        containerListing: await status(
            `${ENDPOINT}/${listingBox.containerName}?restype=container&comp=list`
        )
    };

    console.log('ANONÜÜMNE ligipääs:');
    console.table(access);

    on('private', access.privateRead, 403);
    on('public file', access.publicRead, 200);
    on('public listing', access.publicListing, 403);
    on('container listing', access.containerListing, 200);

    const valid = sasLink({
        container: privateBox.containerName,
        blob: 'ticket.txt',
        minutes: 5
    });

    const expired = sasLink({
        container: privateBox.containerName,
        blob: 'ticket.txt',
        minutes: 5,

        from: new Date(
            Date.now() - 60 * 60 * 1000
        )
    });

    const writer = sasLink({
        container: privateBox.containerName,
        blob: 'new.txt',
        permissions: 'cw'
    });

    const upload = {
        method: 'PUT',

        headers: {
            'x-ms-blob-type': 'BlockBlob'
        },

        body: 'Uus fail'
    };

    const sas = {
        valid: await status(valid),
        expired: await status(expired),

        readOnlyWrite: await status(
            valid,
            upload
        ),

        allowedWrite: await status(
            writer,
            upload
        )
    };

    console.log('SAS kontroll:');
    console.table(sas);

    on('valid sas', sas.valid, 200);
    on('expired sas', sas.expired, 403);
    on('read only', sas.readOnlyWrite, 403);
    on('write sas', sas.allowedWrite, 201);

    const downloadPolicy = B.makeSasPolicy({
        activity: 'download'
    });

    const uploadPolicy = B.makeSasPolicy({
        activity: 'upload',
        fileSizeMb: 40
    });

    console.log('SAS poliitika:');

    console.table({
        download: downloadPolicy,
        upload: uploadPolicy
    });

    on('read permission', downloadPolicy.permissions, 'r');
    on('read minutes', downloadPolicy.lengthMin, 5);
    on('write permission', uploadPolicy.permissions, 'cw');
    on('upload minutes', uploadPolicy.lengthMin, 20);

    console.log('Salvestustasemed:');
    console.table(B.STORAGE_TIERS);

    const hot = B.actualRetention('hot', 2);
    const cool = B.actualRetention('cool', 2);

    console.log('Kaks päeva hoidlas:');

    console.table({
        hot,
        cool
    });

    on('hot billed', hot.billed, 2);
    on('hot penalty', hot.penalty, false);
    on('cool billed', cool.billed, 30);
    on('cool penalty', cool.penalty, true);

    console.log('Ühenduse astmed:');

    console.table(B.CONNECTION_LEVELS);

    const inside = B.bestConnection({
        azureInside: true
    });

    const outside = B.bestConnection({
        azureInside: false,
        keyVault: true
    });

    console.log('Ühenduse valik:');

    console.table({
        inside,
        outside
    });

    on('inside secrets', inside.secrets, 0);
    on('outside secrets', outside.secrets, 1);

    const masked = B.maskSecret(
        CONNECTION_STRING
    );

    console.log('Puhastatud ühendussõne:');
    console.log(masked);

    on(
        'secret removed',
        masked.includes('Eby8vdM02xNO'),
        false
    );

    on(
        'secret masking',
        masked.includes('AccountKey=***'),
        true
    );

    on(
        'private default',
        B.pickTier({}),
        'privateBox'
    );

    on(
        'public without listing',
        B.pickTier({ publicBox: true }),
        'blob'
    );

    on(
        'active file',
        B.pickStorageTier({
            requestsPerMonth: 30,
            ageInDays: 5
        }),
        'hot'
    );

    on(
        'old file',
        B.pickStorageTier({
            requestsPerMonth: 0,
            ageInDays: 400
        }),
        'archive'
    );

} finally {
    for (const box of created) {
        await box.deleteIfExists();
    }
}

console.log('Katse konteinerid kustutatud');

finish();