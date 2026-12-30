import { gzipSync, brotliCompressSync } from 'node:zlib';
import { randomBytes } from 'node:crypto';

import * as P from '../runtime/performance.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const events = Array.from({ length: 200 }, (_, index) => ({
    id: index + 1,
    name: `Kontsert nr ${index + 1}`,
    venue: 'Piletikassa suur saal, Tallinn',
    date: '2026-10-12T19:00:00.000Z',
    price: 24.5,
    seats: 300,
    description: 'Klassikaline kontsert kahes osas'
}));

const json = JSON.stringify(events);

const original = Buffer.byteLength(json);

const gzip = gzipSync(json);
const brotli = brotliCompressSync(json);

function saved(bytes) {
    return Math.round((1 - bytes / original) * 100);
}

console.log('JSON pakkimine:');

console.table([
    {
        type: 'original',
        bytes: original,
        savedPercent: 0
    },
    {
        type: 'gzip',
        bytes: gzip.length,
        savedPercent: saved(gzip.length)
    },
    {
        type: 'brotli',
        bytes: brotli.length,
        savedPercent: saved(brotli.length)
    }
]);

on('gzip smaller', gzip.length < original / 3, true);
on('brotli smaller', brotli.length <= gzip.length, true);

const imageModel = randomBytes(50000);

const packedImage = gzipSync(imageModel);

console.log('Juba pakitud sisu mudel:');

console.table({
    original: imageModel.length,
    packed: packedImage.length
});

on('already compressed', packedImage.length >= 49000, true);

const types = [
    'application/json',
    'text/html',
    'text/css',
    'application/javascript',
    'image/png',
    'video/mp4'
];

const decisions = types.map(type => ({
    type,
    ...P.shouldCompress(type, 5000)
}));

console.log('Pakkimise valik:');
console.table(decisions);

on('json', decisions[0].compress, true);
on('html', decisions[1].compress, true);
on('css', decisions[2].compress, true);
on('javascript', decisions[3].compress, true);
on('png', decisions[4].compress, false);
on('video', decisions[5].compress, false);

console.log('Väikeste vastuste pakkimine:');

const sizes = [300, 900, 1500, 5000].map(bytes => ({
    bytes,
    ...P.shouldCompress('application/json', bytes)
}));

console.table(sizes);

on(
    'small responses',
    sizes.map(x => x.compress),
    [false, false, true, true]
);

console.log('Vahemälu strateegiad:');

console.table(
    ['html', 'js', 'css', 'image', 'api'].map(assetKind => ({
        assetKind,
        strategy: P.pickStrategy({ assetKind })
    }))
);

on(
    'html strategy',
    P.pickStrategy({ assetKind: 'html' }),
    'short lifetime + validation'
);

on(
    'js strategy',
    P.pickStrategy({ assetKind: 'js' }),
    'hash in name'
);

const cdn = P.requestsToServer({
    requests: 100000,
    hitRate: 0.92
});

console.log('CDN 92%:');
console.table(cdn);

on('server requests', cdn.toServer, 8000);
on('saved requests', cdn.savedRequests, 92000);

console.log('Kehtetuks tegemine:');
console.table(P.INVALIDATE);

console.log(P.CDN_TRAP);

on('cdn trap', P.CDN_TRAP.includes('katkise vastuse'), true);

finish();