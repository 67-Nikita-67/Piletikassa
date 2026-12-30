import {
    mkdtemp,
    readFile,
    writeFile,
    rm
} from 'node:fs/promises';

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

import { command } from './c15-util.js';
import { createCheck } from './c12-check.js';

import * as C from '../deploy/ci.js';

const { on, finish } = createCheck();

const all = Object.fromEntries(
    C.STEPS.map(step => [step, true])
);

const green = C.runPipeline(C.STEPS, all);

const red = C.runPipeline(C.STEPS, {
    ...all,
    'tests (node --test)': false
});

console.log('CI/CD toru:');
console.table({ green, red });

on('green', green.succeeded, true);
on('green steps', green.ran.length, 6);
on('red', red.succeeded, false);
on('red steps', red.ran.length, 3);
on('skipped', red.skipped, 3);

const gate = [
    {
        branch: 'feature',
        testsGreen: true
    },
    {
        branch: 'main',
        testsGreen: false
    },
    {
        branch: 'main',
        testsGreen: true
    },
    {
        branch: 'main',
        testsGreen: true,
        approved: true
    },
    {
        branch: 'main',
        testsGreen: true,
        env: 'staging'
    }
].map(input => ({
    ...input,
    ...C.doesDeploy(input)
}));

console.log('Juurutamise värav:');
console.table(gate);

on(
    'deployment gate',
    gate.map(row => row.deploys),
    [false, false, false, true, true]
);

// YAML

const yaml = await readFile(
    new URL('./ci-workflow.yml', import.meta.url),
    'utf8'
);

const valid = C.checkWorkflow(yaml);

const incomplete = C.checkWorkflow(
    yaml.split('\n')
        .filter(line =>
            !line.includes('needs:') &&
            !line.includes('environment:')
        )
        .join('\n')
);

console.log('Töövoo kontroll:');
console.table({ valid, incomplete });

on('valid workflow', valid.ok, true);
on('invalid workflow', incomplete.ok, false);
on('workflow errors', incomplete.errors.length, 2);

// Funktsioonilipud

let included = 0;
let consistent = true;

for (let i = 0; i < 1000; i++) {
    const input = {
        flag: 'new_checkout',
        userId: 'k' + i
    };

    const first = C.flagDecision(input);
    const second = C.flagDecision(input);

    if (first) included++;

    if (first !== second) consistent = false;
}

const expired = C.staleFlags(
    C.FLAGS,
    new Date('2026-10-15')
);

console.log('Funktsioonilipud:');

console.table({
    users: 1000,
    percent: 10,
    included,
    consistent,
    expired: expired.length
});

console.table(expired);

on('canary share',
    included > 50 && included < 160, true);

on('consistent flag', consistent, true);
on('stale flags', expired.length, 2);

// Dockerfile kontroll

const candidates = C.secretsInDockerfile(
    'FROM node:22-alpine\n' +
    'ENV SESSION_SECRET=demo\n' +
    'ARG NPM_TOKEN=demo\n' +
    'ENV PORT=3000\n'
);

console.log('Saladuse kandidaadid:');
console.table(candidates);

on('candidate count', candidates.length, 2);
on('candidate rows', candidates.map(x => x.row), [2, 3]);

// Päris Docker

const root = await mkdtemp(
    join(tmpdir(), 'c15-ci-')
);

const id = randomUUID().slice(0, 8);

const badTag = `c15-secret:${id}`;
const goodTag = `c15-clean:${id}`;

const fakeSecret = `C15_FAKE_SECRET_${id}`;

try {
    await writeFile(
        join(root, 'Dockerfile.bad'),
        `FROM node:22-alpine\nENV SESSION_SECRET=${fakeSecret}\n`
    );

    await writeFile(
        join(root, 'Dockerfile.good'),
        'FROM node:22-alpine\n'
    );

    for (const [file, tag] of [
        ['Dockerfile.bad', badTag],
        ['Dockerfile.good', goodTag]
    ]) {
        await command('docker', [
            'build',
            '-q',
            '-f', join(root, file),
            '-t', tag,
            root
        ]);
    }

    async function history(tag) {
        return command('docker', [
            'history', '--no-trunc',
            '--format', '{{.CreatedBy}}',
            tag
        ]);
    }

    async function inspect(tag) {
        return command('docker', [
            'image', 'inspect', tag,
            '--format', '{{json .Config.Env}}'
        ]);
    }

    const badHistory =
        (await history(badTag)).includes(fakeSecret);

    const badInspect =
        (await inspect(badTag)).includes(fakeSecret);

    const cleanHistory =
        (await history(goodTag)).includes(fakeSecret);

    const cleanInspect =
        (await inspect(goodTag)).includes(fakeSecret);

    const runtime = await command('docker', [
        'run', '--rm',
        '-e', `SESSION_SECRET=${fakeSecret}`,
        goodTag,
        'node', '-e',
        'console.log(Boolean(process.env.SESSION_SECRET))'
    ]);

    console.log('Saladus kujutises:');

    console.table({
        badHistory,
        badInspect,
        cleanHistory,
        cleanInspect,
        runtimeSecret: runtime === 'true'
    });

    on('bad history', badHistory, true);
    on('bad inspect', badInspect, true);
    on('clean history', cleanHistory, false);
    on('clean inspect', cleanInspect, false);
    on('runtime secret', runtime, 'true');

} finally {
    for (const tag of [badTag, goodTag]) {
        await command('docker', [
            'image', 'rm', tag
        ]).catch(() => {});
    }

    await rm(root, {
        recursive: true,
        force: true
    });
}

console.log('Lekkinud saladuse elutsükkel:');
console.table(C.leakSteps({ whereLeaked: 'repo' }));

on(
    'rotate first',
    C.leakSteps({ whereLeaked: 'repo' })[0],
    'vaheta saladus'
);

finish();