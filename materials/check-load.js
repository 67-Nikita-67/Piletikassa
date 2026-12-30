import mysql from 'mysql2/promise';
import { randomBytes } from 'node:crypto';

import * as K from '../runtime/load.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const settings = {
    host: '127.0.0.1',
    port: 3309,
    user: 'root',
    password: process.env.C16_DB_PASSWORD,
    connectTimeout: 10000
};

const database = 'piletikassa_load_' +
    randomBytes(5).toString('hex');

const root = await mysql.createConnection(settings);

let conn;
let created = false;

async function measureQuery() {
    const sql =
        'SELECT id, name FROM customer WHERE email = ?';

    const params = ['customer49999@example.com'];

    await conn.query(sql, params);

    const durations = [];

    for (let i = 0; i < 20; i++) {
        const start = performance.now();

        const [rows] = await conn.query(sql, params);

        if (rows.length !== 1) {
            throw new Error('Vale päringu tulemus');
        }

        durations.push(performance.now() - start);
    }

    durations.sort((a, b) => a - b);

    return Math.round(
        durations[10] * 100
    ) / 100;
}

async function explain() {
    const [rows] = await conn.query(
        'EXPLAIN SELECT id, name FROM customer WHERE email = ?',
        ['customer49999@example.com']
    );

    return rows[0];
}

async function measurePool(limit) {
    const pool = mysql.createPool({
        ...settings,
        database,
        connectionLimit: limit,
        waitForConnections: true
    });

    try {
        await Promise.all(
            Array.from({ length: limit }, () =>
                pool.query('SELECT SLEEP(0.01)')
            )
        );

        const start = performance.now();

        await Promise.all(
            Array.from({ length: 6 }, () =>
                pool.query('SELECT SLEEP(0.2)')
            )
        );

        return Math.round(performance.now() - start);
    } finally {
        await pool.end();
    }
}

try {
    await root.query(`CREATE DATABASE \`${database}\``);

    created = true;

    conn = await mysql.createConnection({
        ...settings,
        database
    });

    await conn.query(`
        CREATE TABLE customer (
            id INT PRIMARY KEY AUTO_INCREMENT,
            email VARCHAR(190) NOT NULL,
            name VARCHAR(120) NOT NULL
        ) ENGINE=InnoDB
    `);

    console.log('Lisan 50 000 rida...');

    for (let start = 0; start < 50000; start += 1000) {
        const rows = Array.from(
            { length: 1000 },
            (_, index) => [
                `customer${start + index}@example.com`,
                `Klient ${start + index}`
            ]
        );

        await conn.query(
            'INSERT INTO customer (email, name) VALUES ?',
            [rows]
        );
    }

    const [count] = await conn.query(
        'SELECT COUNT(*) AS n FROM customer'
    );

    console.log('Ridade arv:', count[0].n);

    on('row count', Number(count[0].n), 50000);

    const withoutMs = await measureQuery();
    const before = await explain();

    await conn.query(
        'CREATE INDEX idx_customer_email ON customer(email)'
    );

    const withMs = await measureQuery();
    const after = await explain();

    console.log('Indeksi katse:');

    console.table([
        {
            kind: 'without index',
            ms: withoutMs,
            type: before.type,
            rows: before.rows,
            key: before.key
        },
        {
            kind: 'with index',
            ms: withMs,
            type: after.type,
            rows: after.rows,
            key: after.key
        }
    ]);

    console.log(
        'Kiiruse suhe:',
        Math.round(withoutMs / Math.max(withMs, 0.01) * 100) / 100
    );

    on('full scan', before.type, 'ALL');
    on('index used', after.key, 'idx_customer_email');
    on('few rows', after.rows <= 2, true);
    on('before rows', before.rows > 10000, true);

    console.log('Indeksi mudel:');
    console.table(K.indexGain({ rowCount: 50000 }));

    console.log('Indeksi valik:');

    console.table([
        {
            kind: 'small',
            ...K.needsIndex({
                rowCount: 50,
                requestsPerDay: 10,
                filters: true
            })
        },
        {
            kind: 'large',
            ...K.needsIndex({
                rowCount: 50000,
                requestsPerDay: 1000,
                filters: true
            })
        },
        {
            kind: 'no filter',
            ...K.needsIndex({
                rowCount: 50000,
                requestsPerDay: 1000,
                filters: false
            })
        }
    ]);

    on(
        'small index',
        K.needsIndex({
            rowCount: 50,
            requestsPerDay: 10,
            filters: true
        }).needed,
        false
    );

    on(
        'no filter index',
        K.needsIndex({
            rowCount: 50000,
            requestsPerDay: 1000,
            filters: false
        }).needed,
        false
    );

    const narrow = await measurePool(2);
    const wide = await measurePool(6);

    console.log('Ühenduste kogum:');

    console.table([
        {
            pool: 2,
            requests: 6,
            ms: narrow
        },
        {
            pool: 6,
            requests: 6,
            ms: wide
        }
    ]);

    const poolModel = K.poolWaitMs({
        requests: 6,
        poolSize: 2,
        requestMs: 200
    });

    console.log('Kogumi mudel:');
    console.table(poolModel);

    on('pool waves', poolModel.waves, 3);
    on('pool model time', poolModel.totalMs, 600);
    on('wide pool faster', wide < narrow, true);

    const diagnoses = [
        { poolWait: 400, dbTimeMs: 20, cpu: 30 },
        { poolWait: 5, dbTimeMs: 300, cpu: 30 },
        { poolWait: 5, dbTimeMs: 20, cpu: 95 }
    ].map(row => ({
        ...row,
        ...K.diagnosis(row)
    }));

    console.log('Diagnoos:');
    console.table(diagnoses);

    on(
        'diagnosis pool',
        diagnoses[0].bottleneck,
        'connection pool'
    );

    on('diagnosis query', diagnoses[1].bottleneck, 'query');
    on('diagnosis application', diagnoses[2].bottleneck, 'application');

    const nPlusOne = {
        join: K.requestsTotal({
            rowCount: 100,
            inLoop: false
        }),

        loop: K.requestsTotal({
            rowCount: 100,
            inLoop: true
        })
    };

    console.log('N+1:');
    console.table(nPlusOne);

    on('join', nPlusOne.join, 1);
    on('loop', nPlusOne.loop, 101);

    const measurements = [
        { load: 10, p95: 45 },
        { load: 25, p95: 52 },
        { load: 50, p95: 61 },
        { load: 100, p95: 190 },
        { load: 200, p95: 940 }
    ];

    console.log('Koormuskõvera mudel:');
    console.table(measurements);

    const curve = K.findBreakingPoint(measurements);

    console.table(curve);

    on('breaking point', curve.breakingPoint, 100);

    const states = [
        { p95: 940, errorRatePercent: 0 },
        { p95: 120, errorRatePercent: 4 },
        { p95: 120, errorRatePercent: 0 }
    ].map(row => ({
        ...row,
        ...K.readResult(row)
    }));

    console.log('Koormustesti tulemused:');
    console.table(states);

    on('slow', states[0].state, 'SLOW');
    on('failing', states[1].state, 'FAILING');
    on('ok', states[2].state, 'ok');

    console.log(K.LOAD_TEST_TRAP);
    console.log('Katse andmebaas:', database);

} finally {
    if (conn) {
        await conn.end();
    }

    if (created) {
        await root.query(`DROP DATABASE \`${database}\``);
        console.log('Ajutine andmebaas kustutatud');
    }

    await root.end();
}

finish();