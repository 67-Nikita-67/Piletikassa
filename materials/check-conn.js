import { SETTINGS } from './c09-db.js';
import * as U from '../db/conn.js';
import { createCheck } from './c09-check.js';

const { on, finish } = createCheck();

function err(env) {
    try {
        U.readSettings(env);
        return '';
    } catch (error) {
        return error.message;
    }
}

const env = {
    DB_HOST: 'h',
    DB_USER: 'u',
    DB_PASSWORD: 'p',
    DB_NAME: 'd'
};

on('Puuduv parool', err({ ...env, DB_PASSWORD: '' }).includes('DB_PASSWORD'), true);

on(
    'Kõik puuduvad',
    Object.keys(env).every(key => err({}).includes(key)),
    true
);

on('Vaikeport', U.readSettings(env).port, 3306);
on('Port', U.readSettings({ ...env, DB_PORT: '3309' }).port, 3309);
on('Tühi parool', err({ ...env, DB_PASSWORD: '' }).includes('DB_PASSWORD'), true);

on('DESC', U.buildOrderBy('price', 'DESC'), 'ORDER BY price DESC, id ASC');
on('ASC', U.buildOrderBy('name'), 'ORDER BY name ASC, id ASC');

on(
    'Vigane suund',
    U.buildOrderBy('name', 'DESC; DROP TABLE ticket'),
    'ORDER BY name ASC, id ASC'
);

let thrown;

try {
    U.buildOrderBy('password_hash');
} catch (error) {
    thrown = error.constructor.name;
}

on('Vigane väli', thrown, 'RangeError');
on('Teisene järjestus', U.buildOrderBy('price').endsWith(', id ASC'), true);

on('IN SQL', U.inClause('id', [1, 2, 3]).sql, 'id IN (?, ?, ?)');
on('IN param', U.inClause('id', [1, 2, 3]).param, [1, 2, 3]);
on('Tühi IN', U.inClause('id', []).sql, '1 = 0');
on('Tühi param', U.inClause('id', []).param, []);

on(
    'Muudetud',
    U.updateResult({ affectedRows: 1, changedRows: 1 }),
    { found: 1, changed: 1, existing: true }
);

on(
    'Sama väärtus',
    U.updateResult({ affectedRows: 1, changedRows: 0 }),
    { found: 1, changed: 0, existing: true }
);

on(
    'Olematu',
    U.updateResult({ affectedRows: 0, changedRows: 0 }).existing,
    false
);

const pool = U.makePool(SETTINGS, { size: 4 });

try {
    const [[first]] = await pool.query(
        'SELECT id FROM event ORDER BY id LIMIT 1'
    );

    on('Leitud', (await U.readEvent(pool, first.id)).id, first.id);
    on('Olematu ID', await U.readEvent(pool, 999999), null);

    async function whereIn(ids) {
        const c = U.inClause('id', ids);

        const [rows] = await pool.execute(
            'SELECT id FROM event WHERE ' + c.sql,
            c.param
        );

        return rows.length;
    }

    on('IN päring', await whereIn([first.id]), 1);
    on('Tühi IN päring', await whereIn([]), 0);

    const result = await pool.execute(
        'SELECT id FROM event LIMIT 3'
    );

    on('Execute kuju', result.length, 2);
    on('Metaandmed', result[1][0].name, 'id');

    const [risk] = await pool.execute(
        'SELECT id FROM event WHERE name = ?',
        ["' OR '1'='1"]
    );

    on('SQL süstimine', risk.length, 0);

    const start = performance.now();

    await Promise.all(
        Array.from(
            { length: 8 },
            () => pool.query('SELECT SLEEP(0.15)')
        )
    );

    const ms = performance.now() - start;

    on('Kaks vooru', ms > 250, true);

    const [[max]] = await pool.query(
        'SELECT @@max_connections AS max_connections'
    );

    console.table({
        connections: 4,
        queries: 8,
        elapsedMs: Math.round(ms),
        injectionRows: risk.length,
        executeElements: result.length,
        maxConnections: max.max_connections
    });

    console.table([
        U.updateResult({ affectedRows: 1, changedRows: 1 }),
        U.updateResult({ affectedRows: 1, changedRows: 0 }),
        U.updateResult({ affectedRows: 0, changedRows: 0 })
    ]);

    const examples = [
        ['Väärtus', 'SELECT id FROM event WHERE price = ?', [24]],
        ['LIMIT', 'SELECT id FROM event LIMIT ?', [1]],
        ['Veeru nimi', 'SELECT ? FROM event', ['name']],
        ['Tabeli nimi', 'SELECT * FROM ?', ['event']],
        ['ORDER BY', 'SELECT id FROM event ORDER BY ?', ['price']],
        ['Suund', 'SELECT id FROM event ORDER BY price ?', ['DESC']]
    ];

    for (const [name, sql, params] of examples) {
        try {
            const [rows] = await pool.execute(sql, params);
            console.log(name, '->', rows.slice(0, 1));
        } catch (error) {
            console.log(name, '->', error.code);
        }
    }
} finally {
    await pool.end();
}

finish();