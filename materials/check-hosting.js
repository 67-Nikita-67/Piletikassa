import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { randomBytes } from 'node:crypto';

import { createCheck } from './c12-check.js';
import { makeSlots } from './slots.js';
import * as H from '../cloud/hosting.js';

const { on, finish } = createCheck();

const exec = promisify(execFile);

const container = 'piletikassa-c09-mysql';

const sourceDb = process.argv[2] || 'piletikassa';

if (!['piletikassa', 'piletikassa_c09'].includes(sourceDb)) {
    throw new Error('Vale lÃ¤hteandmebaas');
}

const restoreDb =
    'piletikassa_restore_' +
    randomBytes(5).toString('hex');

const complete = H.readSettings({
    DB_HOST: 'localhost',
    DB_NAME: sourceDb
}, [
    'DB_HOST',
    'DB_NAME'
]);

console.log('Seaded:');
console.table(complete);

on('complete', complete.DB_NAME, sourceDb);

let missingError = '';

try {
    H.readSettings({
        DB_HOST: 'localhost'
    }, [
        'DB_HOST',
        'DB_PASSWORD'
    ]);
} catch (error) {
    missingError = error.message;
}

console.log('Puuduvad seaded:', missingError);

on(
    'missing settings',
    missingError.includes('DB_PASSWORD'),
    true
);

const before = {
    production: {
        VERSION: 'v1',
        DB_HOST: 'prod.mysql',
        DB_NAME: 'piletikassa',
        ENVIRONMENT: 'prod'
    },

    staging: {
        VERSION: 'v2',
        DB_HOST: 'test.mysql',
        DB_NAME: 'piletikassa_test',
        ENVIRONMENT: 'test'
    }
};

const sticky = H.swapPreview(
    before,
    H.STICKY
);

const normal = H.swapPreview(
    before,
    []
);

console.log('Kleepuvate seadetega:');
console.table(sticky);

console.log('Ilma kleepuvate seadeteta:');
console.table(normal);

on('sticky changes', sticky.length, 1);
on('normal changes', normal.length, 4);

const slots = makeSlots(before, H.STICKY);

const after = slots.swap();

console.log('PÃ¤rast vahetust:');
console.table(after);

on('version', after.VERSION, 'v2');
on('production db', after.DB_HOST, 'prod.mysql');
on('environment', after.ENVIRONMENT, 'prod');

const rollback = slots.swap();

on('rollback', rollback.VERSION, 'v1');

const narrow = [
    {
        name: 'office',
        from: '90.190.10.0',
        end: '90.190.10.255'
    },
    {
        name: 'app',
        from: '20.50.1.7',
        end: '20.50.1.7'
    }
];

const open = [
    {
        name: 'all',
        from: '0.0.0.0',
        end: '255.255.255.255'
    }
];

const firewall = [
    {
        ip: '90.190.10.42',
        ...H.ipAllowed('90.190.10.42', narrow)
    },
    {
        ip: '185.20.7.9',
        ...H.ipAllowed('185.20.7.9', narrow)
    },
    {
        ip: '185.20.7.9',
        ...H.ipAllowed('185.20.7.9', open)
    }
];

console.log('TulemÃ¼Ã¼ri mudel:');
console.table(firewall);

on('office', firewall[0].allowed, true);
on('foreign narrow', firewall[1].allowed, false);
on('foreign open', firewall[2].allowed, true);

async function mysql(sql, database) {
    const args = [
        'exec',
        container,
        'mysql',
        '-uroot',
        '-pkursus',
        '-N',
        '-B'
    ];

    if (database) {
        args.push(database);
    }

    args.push('-e', sql);

    const result = await exec(
        'docker',
        args,
        {
            maxBuffer: 64 * 1024 * 1024
        }
    );

    return result.stdout.trim();
}

async function restore(dump) {
    await new Promise((resolve, reject) => {
        const child = spawn('docker', [
            'exec',
            '-i',
            container,
            'mysql',
            '-uroot',
            '-pkursus',
            restoreDb
        ]);

        let errors = '';

        child.stderr.on('data', data => {
            errors += data.toString();
        });

        child.stdout.resume();

        child.on('error', reject);
        child.stdin.on('error', reject);

        child.on('close', code => {
            if (code === 0) {
                resolve();
            } else {
                reject(new Error(errors));
            }
        });

        child.stdin.end(dump);
    });
}

const originalBefore = Number(
    await mysql(
        'SELECT COUNT(*) FROM seat',
        sourceDb
    )
);

const dumpStart = performance.now();

const dump = await exec('docker', [
    'exec',
    container,
    'mysqldump',
    '-uroot',
    '-pkursus',
    '--single-transaction',
    '--set-gtid-purged=OFF',
    '--no-tablespaces',
    sourceDb
], {
    maxBuffer: 64 * 1024 * 1024,
    encoding: 'buffer'
});

const dumpMs = Math.round(
    performance.now() - dumpStart
);

await mysql(
    `CREATE DATABASE \`${restoreDb}\``
);

try {
    const restoreStart = performance.now();

    await restore(dump.stdout);

    const restoreMs = Math.round(
        performance.now() - restoreStart
    );

    const restored = Number(
        await mysql(
            'SELECT COUNT(*) FROM seat',
            restoreDb
        )
    );

    const originalAfter = Number(
        await mysql(
            'SELECT COUNT(*) FROM seat',
            sourceDb
        )
    );

    console.log('Varundamine ja taastamine:');

    console.table({
        originalDatabase: sourceDb,
        restoredDatabase: restoreDb,

        dumpKb: Math.round(
            dump.stdout.length / 1024
        ),

        dumpMs,
        restoreMs,
        originalBefore,
        restored,
        originalAfter
    });

    on('dump', dump.stdout.length > 1000, true);
    on('restored', restored, originalBefore);
    on('original count', originalAfter, originalBefore);

} finally {
    await mysql(
        `DROP DATABASE \`${restoreDb}\``
    );
}

const databases = await mysql('SHOW DATABASES');

on(
    'cleanup',
    databases.split(/\r?\n/).includes(restoreDb),
    false
);

console.log('Ajutine andmebaas kustutatud');

finish();
