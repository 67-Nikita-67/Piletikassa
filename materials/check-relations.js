import {
    makeTestPool,
    fillForTest,
    cleanTests,
    warmUp,
    clock,
    TEST_PREFIX
} from './c09-db.js';

import * as S from '../db/relations.js';

import { createCheck } from './c09-check.js';

const { on, finish } = createCheck();

const pool = makeTestPool();
const N = Number(process.env.ROWS ?? 2000);

let temporaryOrder;
let probandId;

try {
    await cleanTests(pool);
    await fillForTest(pool, N);

    const [[event]] = await pool.execute(
        'SELECT id, venue_id, starts_at FROM event ' +
        'WHERE name NOT LIKE ? ORDER BY id LIMIT 1',
        [TEST_PREFIX + '%']
    );

    const [[user]] = await pool.query(
        'SELECT id FROM user ORDER BY id LIMIT 1'
    );

    const [order] = await pool.execute(
        'INSERT INTO orders (user_id) VALUES (?)',
        [user.id]
    );

    temporaryOrder = order.insertId;

    const [seats] = await pool.execute(`
        SELECT s.id
        FROM seat s
        LEFT JOIN ticket t ON t.seat_id = s.id
        WHERE s.event_id = ? AND t.id IS NULL
        ORDER BY s.id LIMIT 3
    `, [event.id]);

    await pool.query(
        'INSERT INTO ticket (order_id, seat_id) VALUES ?',
        [seats.map(s => [temporaryOrder, s.id])]
    );

    await warmUp(pool);

    const c1 = { queries: 0 };
    const c2 = { queries: 0 };
    const c3 = { queries: 0 };

    const a = await clock(() => S.eventsN1(pool, c1));
    const b = await clock(() => S.eventsJoin(pool, c2));
    const c = await clock(() => S.eventsTwoQueries(pool, c3));

    on('JOIN päringud', c2.queries, 1);
    on('Kaks päringut', c3.queries, 2);
    on('N+1 päringud', c1.queries, a.rows.length + 1);

    on(
        'Sama arv',
        [a.rows.length, b.rows.length, c.rows.length],
        [a.rows.length, a.rows.length, a.rows.length]
    );

    on('N+1 sama vastus', a.rows, b.rows);
    on('Kaks päringut sama vastus', c.rows, b.rows);
    on('Müügita sündmused', b.rows.some(r => r.sold === 0), true);
    on('N+1 on aeglasem', a.ms > b.ms, true);

    console.table([
        {
            strategy: 'N+1',
            queries: c1.queries,
            rows: a.rows.length,
            ms: a.ms.toFixed(2)
        },
        {
            strategy: 'JOIN',
            queries: c2.queries,
            rows: b.rows.length,
            ms: b.ms.toFixed(2)
        },
        {
            strategy: 'Two queries',
            queries: c3.queries,
            rows: c.rows.length,
            ms: c.ms.toFixed(2)
        }
    ]);

    console.log(
        'N+1 aeglasem:',
        (a.ms / Math.max(b.ms, 0.001)).toFixed(1)
    );

    const [[inner]] = await pool.query(`
        SELECT COUNT(DISTINCT e.id) AS n
        FROM event e
        JOIN seat s ON s.event_id = e.id
    `);

    console.table({
        leftJoin: b.rows.length,
        innerJoin: inner.n
    });

    const [proband] = await pool.execute(
        'INSERT INTO user (email, name, password_hash) VALUES (?, ?, ?)',
        ['paisumine@proov.ee', 'Proovikasutaja', 'x']
    );

    probandId = proband.insertId;

    for (let i = 0; i < 3; i++) {
        await pool.execute(
            'INSERT INTO orders (user_id) VALUES (?)',
            [probandId]
        );
    }

    for (const name of ['Paisumise proov A', 'Paisumise proov B']) {
        await pool.execute(`
            INSERT INTO event
            (venue_id, organizer_id, name, starts_at, seat_count, price)
            VALUES (?, ?, ?, ?, 10, 5)
        `, [event.venue_id, probandId, name, event.starts_at]);
    }

    const measured = await S.bloat(pool, probandId);

    on('COUNT', measured.counted, 6);
    on('COUNT DISTINCT', [measured.orders, measured.events], [3, 2]);

    console.log('Paisumine:');
    console.table(measured);

    on('Aggregate', S.suggestStrategy({ relationKind: 'aggregate' }), 'join');
    on('One to one', S.suggestStrategy({ relationKind: 'one_to_one' }), 'join');

    on(
        'Many children',
        S.suggestStrategy({
            relationKind: 'one_to_many',
            parentFields: 10,
            childrenAvg: 50
        }),
        'two_queries'
    );

    on(
        'Few children',
        S.suggestStrategy({
            relationKind: 'one_to_many',
            parentFields: 10,
            childrenAvg: 2
        }),
        'join'
    );

    on('N+1 valik', S.CHOICE.n_plus_1.fits, 'mitte kunagi');

    await pool.execute(
        'DELETE FROM event WHERE organizer_id = ?',
        [probandId]
    );

    console.log('Paisumine ilma sündmusteta:', await S.bloat(pool, probandId));

    const cleaned = await cleanTests(pool);

    on('Ajutised read eemaldatud', cleaned, N);
} finally {
    if (temporaryOrder) {
        await pool.execute(
            'DELETE FROM orders WHERE id = ?',
            [temporaryOrder]
        );
    }

    if (probandId) {
        await pool.execute('DELETE FROM orders WHERE user_id = ?', [probandId]);
        await pool.execute('DELETE FROM event WHERE organizer_id = ?', [probandId]);
        await pool.execute('DELETE FROM user WHERE id = ?', [probandId]);
    }

    await cleanTests(pool);
    await pool.end();
}

finish();