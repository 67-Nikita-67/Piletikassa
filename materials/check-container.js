import {
    mkdtemp,
    copyFile,
    writeFile,
    appendFile,
    stat,
    rm
} from 'node:fs/promises';

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

import {
    command,
    run,
    waitForJson
} from './c15-util.js';

import { createCheck } from './c12-check.js';

import * as C from '../deploy/container.js';

const { on, finish } = createCheck();

console.log('Kihtide järjekord:');

const naiveOrder =
    C.layerOrder(C.NAIVE.split('\n'));

const multiOrder =
    C.layerOrder(C.MULTISTAGE.split('\n'));

console.table({
    naive: naiveOrder,
    multistage: multiOrder
});

on('naive order', naiveOrder.ok, false);
on('multi order', multiOrder.ok, true);

const fast = C.buildTime({
    installS: 40,
    copyS: 2,
    codeChange: true,
    orderOk: true
});

const slow = C.buildTime({
    installS: 40,
    copyS: 2,
    codeChange: true,
    orderOk: false
});

console.log('Vahemälu arvutus:');
console.table({ fast, slow });

on('fast seconds', fast.seconds, 2);
on('slow seconds', slow.seconds, 42);

on(
    'npm ci lock',
    C.isRepeatable({
        lockFileExists: true,
        cmd: 'npm ci'
    }).repeatable,
    true
);

on(
    'missing lock',
    C.isRepeatable({
        lockFileExists: false,
        cmd: 'npm ci'
    }).repeatable,
    false
);

// Kontekst

const files = [];

for (const name of [
    'package.json',
    'package-lock.json',
    'server.js',
    '.dockerignore'
]) {
    const info = await stat(
        new URL(`./app/${name}`, import.meta.url)
    );

    files.push({
        path: name,
        bytes: info.size
    });
}

files.push(
    {
        path: 'node_modules/express/index.js',
        bytes: 2400000
    },
    {
        path: '.git/objects/test',
        bytes: 1100000
    },
    {
        path: 'server.log',
        bytes: 320000
    }
);

const without = C.contextSize(files, []);
const withIgnore = C.contextSize(files);

console.log('Ehituse kontekst:');
console.table({ without, withIgnore });

on('excluded files', withIgnore.excluded, 3);
on('saved bytes', withIgnore.savedBytes, 3820000);

// Päris Docker

const root = await mkdtemp(
    join(tmpdir(), 'c15-container-')
);

const id = randomUUID().slice(0, 8);

const naiveTag = `c15-naive:${id}`;
const multiTag = `c15-multi:${id}`;
const secondTag = `c15-second:${id}`;

let container;

async function build(file, tag) {
    console.log('Ehitan:', tag);

    const begin = performance.now();

    const result = await run('docker', [
        'build',
        '--progress=plain',
        '-f', join(root, file),
        '-t', tag,
        root
    ], {
        maxBuffer: 32 * 1024 * 1024,
        timeout: 600000
    });

    const logs = result.stdout + result.stderr;

    const step = logs.match(
        /^(#\d+)\s+.*RUN npm ci\s*$/m
    );

    const cached = Boolean(
        step && logs.includes(
            step[1] + ' CACHED'
        )
    );

    return {
        ms: Math.round(
            performance.now() - begin
        ),
        cached
    };
}

async function size(tag) {
    const bytes = Number(
        await command('docker', [
            'image',
            'inspect',
            tag,
            '--format', '{{.Size}}'
        ])
    );

    return Number(
        (bytes / 1000000).toFixed(2)
    );
}

try {
    for (const file of [
        'package.json',
        'package-lock.json',
        'server.js',
        '.dockerignore'
    ]) {
        await copyFile(
            new URL(`./app/${file}`, import.meta.url),
            join(root, file)
        );
    }

    await writeFile(
        join(root, 'Dockerfile.naive'),
        C.NAIVE
    );

    await writeFile(
        join(root, 'Dockerfile'),
        C.MULTISTAGE
    );

    const naive = await build(
        'Dockerfile.naive',
        naiveTag
    );

    const multi = await build(
        'Dockerfile',
        multiTag
    );

    const naiveMB = await size(naiveTag);
    const multiMB = await size(multiTag);

    await appendFile(
        join(root, 'server.js'),
        '\n// C15 cache test\n'
    );

    const second = await build(
        'Dockerfile',
        secondTag
    );

    console.log('Kujutiste suurused:');

    console.table({
        naiveMB,
        multiMB,
        ratio: Number(
            (naiveMB / multiMB).toFixed(2)
        )
    });

    console.log('Ehituse mõõtmised:');

    console.table({
        naiveMs: naive.ms,
        firstMultiMs: multi.ms,
        secondMultiMs: second.ms,
        npmCiCached: second.cached
    });

    on('smaller image',
        multiMB < naiveMB, true);

    on('cached npm ci',
        second.cached, true);

    container = await command('docker', [
        'run', '-d', '--rm',
        '-p', '127.0.0.1::3000',
        '-e', 'VERSION=v-container',
        multiTag
    ]);

    const address = await command('docker', [
        'port', container, '3000/tcp'
    ]);

    const health = await waitForJson(
        `http://${address}/health`
    );

    console.log('Tervisekontroll:');
    console.table(health.body);

    on('health', health.body.state, 'ok');
    on('version', health.body.version, 'v-container');
    on('environment', health.body.env, 'production');

} finally {
    if (container) {
        await command('docker', [
            'rm', '-f', container
        ]).catch(() => {});
    }

    for (const tag of [
        naiveTag,
        multiTag,
        secondTag
    ]) {
        await command('docker', [
            'image', 'rm', tag
        ]).catch(() => {});
    }

    await rm(root, {
        recursive: true,
        force: true
    });
}

finish();