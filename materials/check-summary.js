import { createServer } from 'node:http';
import mysql from 'mysql2/promise';

import * as K from '../runtime/summary.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const healthy = K.recoveryDrill({
    daysSinceLastDrill: 30,
    measuredRtoMin: 20,
    allowedRtoMin: 60,
    backupAgeHours: 6
});

const badly = K.recoveryDrill({
    daysSinceLastDrill: 400,
    measuredRtoMin: 180,
    allowedRtoMin: 60,
    backupAgeHours: 72
});

console.log('Taasteharjutus:');

console.table([
    {
        kind: 'healthy',
        ok: healthy.ok,
        findings: healthy.findings.length
    },
    {
        kind: 'bad',
        ok: badly.ok,
        findings: badly.findings.length
    }
]);

console.table(badly.findings);

on('healthy backup', healthy.ok, true);
on('bad backup', badly.ok, false);
on('three findings', badly.findings.length, 3);
on('rto exceeded', badly.findings[1].includes('180 min'), true);

const conn = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3309,
    user: 'root',
    password: process.env.C16_DB_PASSWORD,
    database: 'piletikassa_c09',
    connectTimeout: 10000
});

let dbMs = 0;

const server = createServer(async (req, res) => {
    try {
        const start = performance.now();

        const [rows] = await conn.query(
            'SELECT COUNT(*) AS seatCount FROM seat'
        );

        dbMs = performance.now() - start;

        res.setHeader(
            'Content-Type',
            'application/json'
        );

        res.end(JSON.stringify(rows));
    } catch {
        res.statusCode = 500;
        res.end('database error');
    }
});

await new Promise(resolve => {
    server.listen(0, '127.0.0.1', resolve);
});

const url = `http://127.0.0.1:${server.address().port}/api/seats`;

function round(value) {
    return Math.round(value * 100) / 100;
}

try {
    const warmup = await fetch(url);

    await warmup.text();

    const start = performance.now();

    const response = await fetch(url);

    const body = await response.text();

    const total = performance.now() - start;

    const appAndNetwork = Math.max(0, total - dbMs);

    console.log('Üks päring läbi serveri ja andmebaasi:');

    console.table({
        status: response.status,
        totalMs: round(total),
        databaseMs: round(dbMs),
        appAndNetworkMs: round(appAndNetwork),
        databasePercent: round(dbMs / total * 100)
    });

    console.log('Andmebaasi vastus:');
    console.log(body);

    on('http status', response.status, 200);
    on('json array', Array.isArray(JSON.parse(body)), true);
    on('database measured', dbMs > 0, true);
    on('app measured', appAndNetwork > 0, true);
    on(
        'total measured',
        Math.round(dbMs + appAndNetwork),
        Math.round(total)
    );

} finally {
    await new Promise(resolve => server.close(resolve));

    await conn.end();
}

console.log('Päringu tee:');
console.table(K.PATH);

const budget = K.budget();

console.log('Aja-eelarve:');
console.table(budget);

on('eight steps', budget.steps, 8);
on('budget total', budget.total, 200);
on('lectures', K.PATH.every(row => Boolean(row.lecture)), true);

const slow = K.fitsBudget({
    dns: 40,
    proxy: 8,
    route: 4,
    db: 420,
    response: 12
}, 200);

const fast = K.fitsBudget({
    db: 50,
    response: 40
}, 200);

console.log('Aja-eelarve kontroll:');
console.table({ slow, fast });

on('slow total', slow.total, 484);
on('largest part', slow.placeToFix, 'db');
on('largest time', slow.placeMs, 420);
on('fast result', fast.fits, true);
on('fast no fix', fast.placeToFix, null);

console.log('Edasised tööriistad:');
console.table(K.FURTHER);

console.log('Tööriista valik:');

console.table({
    noProblem: K.needsTool({
        tool: 'orm',
        problem: 'meil ei ole probleemi'
    }),

    realProblem: K.needsTool({
        tool: 'iac',
        problem: 'korratav infrastruktuur'
    })
});

on('five tools', Object.keys(K.FURTHER).length, 5);

on(
    'no problem',
    K.needsTool({
        tool: 'orm',
        problem: 'meil ei ole probleemi'
    }).advice,
    'not yet'
);

on(
    'real problem',
    K.needsTool({
        tool: 'iac',
        problem: 'korratav'
    }).advice,
    'consider'
);

console.log('Kursuse kokkuvõte:');
console.log(K.LAST_SENTENCE);

finish();