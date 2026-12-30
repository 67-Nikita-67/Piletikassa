import mysql from 'mysql2/promise';

import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

import { createCheck } from './c12-check.js';

import * as M from '../deploy/migration.js';

const { on, finish } = createCheck();

const settings = {
    host: '127.0.0.1',
    port: 3309,
    user: 'root',

    // Kohaliku C09 õppekonteineri parool
    password:
        process.env.C15_DB_PASSWORD ?? 'kursus',

    allowPublicKeyRetrieval: true
};

const database =
    'piletikassa_deploy_' +
    randomUUID().replaceAll('-', '').slice(0, 10);

const root = await mysql.createConnection(settings);

let connection;
let created = false;

try {
    await root.query(
        `CREATE DATABASE \`${database}\``
    );

    created = true;

    connection = await mysql.createConnection({
        ...settings,
        database
    });

    const request = async (sql, args = []) => {
        const [rows] = await connection.query(
            sql, args
        );

        return rows;
    };

    const applier = M.makeApplier({ request });

    const initial = await readFile(
        new URL(
            './schema/01_initial.sql',
            import.meta.url
        ),
        'utf8'
    );

    const statements = initial
        .split(/\r?\n/)
        .filter(line =>
            !line.trim().startsWith('--')
        )
        .join('\n')
        .split(';')
        .map(sql => sql.trim())
        .filter(Boolean);

    const migrations = [
        {
            number: 1,
            name: 'initial',
            up: statements,

            down: [
                'DROP TABLE orders',
                'DROP TABLE customer'
            ]
        },
        {
            number: 2,
            name: 'add phone',

            up: [
                'ALTER TABLE customer ADD COLUMN phone VARCHAR(30) NULL'
            ],

            down: [
                'ALTER TABLE customer DROP COLUMN phone'
            ]
        }
    ];

    const first = await applier.apply(migrations);
    const second = await applier.apply(migrations);

    console.log('Migratsioonide kordamine:');

    console.table([
        {
            run: 1,
            applied: first.applied.length,
            skipped: first.skippedOnes
        },
        {
            run: 2,
            applied: second.applied.length,
            skipped: second.skippedOnes
        }
    ]);

    on('first', first.applied, [1, 2]);
    on('second', second.applied, []);
    on('skipped', second.skippedOnes, 2);

    await request(
        'INSERT INTO customer (name, email) VALUES (?, ?)',
        ['Mari', 'mari@example.test']
    );

    const oldQuery = () => request(
        'SELECT name, email FROM customer'
    );

    const newQuery = () => request(
        'SELECT name, email, phone FROM customer'
    );

    const oldWorks = await oldQuery().then(
        () => 'WORKS'
    );

    const newWorks = await newQuery().then(
        () => 'WORKS'
    );

    await request(
        'ALTER TABLE customer RENAME COLUMN email TO email_address'
    );

    const afterRename = await oldQuery().then(
        () => 'WORKS',
        error => error.code
    );

    console.log('Vana ja uus kood:');

    console.table({
        oldWorks,
        newWorks,
        afterRename
    });

    on('old works', oldWorks, 'WORKS');
    on('new works', newWorks, 'WORKS');

    on(
        'rename breaks',
        afterRename,
        'ER_BAD_FIELD_ERROR'
    );

    await request(
        'ALTER TABLE customer RENAME COLUMN email_address TO email'
    );

    await request(
        'UPDATE customer SET phone = ?',
        ['5123456']
    );

    const before = (
        await request('SELECT phone FROM customer')
    )[0].phone;

    await applier.rollback(migrations[1]);

    const versionsAfterRollback =
        await applier.done();

    const again = await applier.apply([
        migrations[1]
    ]);

    const after = (
        await request('SELECT phone FROM customer')
    )[0].phone;

    const customerCount = Number(
        (await request(
            'SELECT COUNT(*) AS n FROM customer'
        ))[0].n
    );

    console.log('Tagasipööramine:');

    console.table({
        before,
        after,
        customerCount,
        versionsAfterRollback:
            versionsAfterRollback.join(','),
        appliedAgain: again.applied.length
    });

    on('phone before', before, '5123456');
    on('rollback versions', versionsAfterRollback, [1]);
    on('applied again', again.applied, [2]);
    on('phone lost', after, null);
    on('customer preserved', customerCount, 1);

    const changes = [
        'ALTER TABLE customer ADD COLUMN x INT NULL',
        'ALTER TABLE customer ADD COLUMN x INT NOT NULL',
        'ALTER TABLE customer DROP COLUMN phone',
        'ALTER TABLE customer RENAME COLUMN email TO address',
        'DROP TABLE customer',
        'CREATE TABLE example (id INT)'
    ].map(sql => ({
        sql,
        safe: M.isSafeDuringDeploy(sql).safe
    }));

    console.log('Muudatuste ohutus:');
    console.table(changes);

    on(
        'safe changes',
        changes.map(row => row.safe),
        [true, false, false, false, false, true]
    );

    console.log('Laienda ja ahenda:');
    console.table(M.EXPAND_CONTRACT);

    console.log('Juurutamise järjekord:');

    console.table(
        M.deployOrder({
            migrationHasExpand: true,
            migrationHasContract: true
        })
    );

    console.log('Katse andmebaas:', database);

} finally {
    if (connection) {
        await connection.end();
    }

    if (created) {
        await root.query(
            `DROP DATABASE \`${database}\``
        );

        console.log('Ajutine andmebaas kustutatud');
    }

    const [existing] = await root.query(
        "SHOW DATABASES LIKE 'piletikassa_c09'"
    );

    on('C09 database exists', existing.length, 1);

    await root.end();
}

finish();