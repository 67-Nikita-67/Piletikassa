import {
    mkdtemp,
    mkdir,
    writeFile,
    readFile,
    rm
} from 'node:fs/promises';

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { command } from './c15-util.js';
import { createCheck } from './c12-check.js';

import * as S from '../deploy/strategy.js';

const { on, finish } = createCheck();

const cases = [
    {
        name: 'big bang',

        ...S.release({
            userCount: 10000,
            strategy: 'big bang'
        })
    },
    {
        name: 'blue-green',

        ...S.release({
            userCount: 10000,
            strategy: 'blue-green',
            detectedAt: 1,
            totalTime: 10
        })
    },
    {
        name: 'canary',

        ...S.release({
            userCount: 10000,
            strategy: 'canary',
            canaryPercent: 5
        })
    }
];

console.log('Juurutamise strateegiad:');
console.table(cases);

on('big bang', cases[0].touched, 10000);
on('blue-green', cases[1].touched, 1000);
on('canary', cases[2].touched, 500);

const faster = S.release({
    userCount: 10000,
    strategy: 'blue-green',
    detectedAt: 0.1,
    totalTime: 10
});

console.log('Kiirem avastamine:', faster);
on('faster', faster.touched, 100);

// Päris Git

const root = await mkdtemp(
    join(tmpdir(), 'c15-git-')
);

const local = join(root, 'local');
const bare = join(root, 'production.git');
const work = join(root, 'app');

const git = (...args) =>
    command('git', ['-C', local, ...args]);

const serverGit = (...args) =>
    command('git', [
        '--git-dir', bare,
        '--work-tree', work,
        ...args
    ]);

const version = async () =>
    (await readFile(
        join(work, 'version.txt'), 'utf8'
    )).trim();

const save = async text => {
    await writeFile(
        join(local, 'version.txt'),
        text
    );

    await git('add', 'version.txt');
    await git('commit', '-m', text);
};

const deploy = async (target = 'main') => {
    await serverGit(
        'checkout', '-f', target
    );

    return version();
};

try {
    await mkdir(local);
    await mkdir(work);

    await command('git', [
        'init', '--bare', '-b', 'main', bare
    ]);

    await git('init', '-b', 'main');
    await git('config', 'user.name', 'C15 Trial');
    await git('config', 'user.email', 'trial@example.test');
    await git('config', 'commit.gpgsign', 'false');

    await git('remote', 'add', 'production', bare);

    await save('v1');
    await git('push', 'production', 'main');

    const v1 = await deploy();

    const sameCommit =
        await git('rev-parse', 'main') ===
        await serverGit('rev-parse', 'main');

    await save('v2');
    await git('push', 'production', 'main');

    const v2 = await deploy();

    const previous = await serverGit(
        'rev-parse', 'main~1'
    );

    const rollback = await deploy(previous);

    await deploy();

    await git('checkout', '-b', 'price-list');
    await save('v3');
    await git('push', 'production', 'price-list');

    const afterBranch = await deploy();

    await git('checkout', 'main');

    await git(
        'merge', '--no-ff',
        '-m', 'merge price-list',
        'price-list'
    );

    await git('push', 'production', 'main');

    const merged = await deploy();

    await git('tag', '-a', 'v1.0', '-m', 'release');
    await git('push', 'production', 'v1.0');

    await save('v4');
    await git('push', 'production', 'main');

    const mainNow = await deploy();
    const tagVersion = await deploy('v1.0');

    console.log('Git juurutamise katse:');

    console.table({
        first: v1,
        sameCommit,
        second: v2,
        rollback,
        afterBranch,
        merged,
        mainNow,
        tagVersion
    });

    on('first deployment', v1, 'v1');
    on('same commit', sameCommit, true);
    on('second deployment', v2, 'v2');
    on('rollback', rollback, 'v1');
    on('branch isolated', afterBranch, 'v2');
    on('merge deployment', merged, 'v3');
    on('main v4', mainNow, 'v4');
    on('tag unchanged', tagVersion, 'v3');

} finally {
    await rm(root, {
        recursive: true,
        force: true
    });
}

// Takistused

const ready = S.isDeployable({
    committed: true,
    remoteBranchExists: true,
    lockFile: true,
    testsGreen: true
});

const broken = S.isDeployable({
    committed: false,
    remoteBranchExists: true,
    lockFile: false,
    testsGreen: false
});

console.log('Juurutamise takistused:');
console.log(broken);

console.log('Juurutamise viisid:');
console.table(S.WAYS);

on('ready', ready.deployable, true);
on('broken rejected', broken.deployable, false);
on('obstacle count', broken.obstacles.length, 3);

finish();