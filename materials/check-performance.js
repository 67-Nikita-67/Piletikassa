import {
    makeTestPool,
    fillForTest,
    cleanTests,
    warmUp,
    clock
} from './c09-db.js';

import * as J from '../db/performance.js';

import { createCheck } from './c09-check.js';

const { on, finish } = createCheck();

const pool = makeTestPool();
const N = 2000;

try {
    await cleanTests(pool);
    await fillForTest(pool, N);
    await warmUp(pool);

    const wrong = await clock(() =>
        J.listWRONG(pool, { search: 'Proovis', per: 20 })
    );

    const right = await clock(() =>
        J.list(pool, { search: 'Proovis', per: 20 })
    );

    on(
        '20 rida',
        [wrong.rows.rows.length, right.rows.rows.length],
        [20, 20]
    );

    on(
        'Sama total',
        Number(right.rows.total),
        wrong.rows.total
    );

    const [[count]] = await pool.query(
        'SELECT COUNT(*) AS n FROM event'
    );

    on('Kõik read', wrong.rows.total <= count.n, true);

    console.table({
        memoryMs: wrong.ms.toFixed(2),
        databaseMs: right.ms.toFixed(2),
        totalRows: count.n
    });

    const page1 = await J.list(pool, { page: 1, per: 10 });
    const page2 = await J.list(pool, { page: 2, per: 10 });

    const ids = new Set(
        [...page1.rows, ...page2.rows].map(row => row.id)
    );

    on('Leheküljed ei kordu', ids.size, 20);

    on(
        'Järjestus',
        page1.rows.every(
            (row, i) => i === 0 ||
                page1.rows[i - 1].starts_at <= row.starts_at
        ),
        true
    );

    const first = J.cursorQuery({ per: 5 });

    const [firstRows] = await pool.execute(
        first.sql,
        first.param
    );

    on('Esimene kursor', firstRows.length, 5);

    const last = firstRows[firstRows.length - 1];

    const next = J.cursorQuery({
        afterStart: last.starts_at,
        afterId: last.id,
        per: 5
    });

    const [nextRows] = await pool.execute(
        next.sql,
        next.param
    );

    on('Teine kursor', nextRows.length, 5);
    on('Piir ei kordu', nextRows.some(r => r.id === last.id), false);

    const [every] = await pool.query(
        'SELECT id FROM event ORDER BY starts_at, id'
    );

    const expected = every.map(row => row.id);
    const walked = [];

    let cursor = J.cursorQuery({ per: 7 });

    for (
        let guard = 0;
        guard <= Math.ceil(expected.length / 7) + 2;
        guard++
    ) {
        const [rows] = await pool.execute(
            cursor.sql,
            cursor.param
        );

        walked.push(...rows.map(row => row.id));

        if (rows.length < 7) break;

        const end = rows[rows.length - 1];

        cursor = J.cursorQuery({
            afterStart: end.starts_at,
            afterId: end.id,
            per: 7
        });
    }

    on(
        'Kõik read täpselt üks kord',
        [
            walked.length,
            new Set(walked).size,
            walked.every((id, i) => id === expected[i])
        ],
        [expected.length, expected.length, true]
    );

    console.log('Kursoriga läbitud ridu:', walked.length);

    on(
        'Indeksi prefiks',
        J.indexHelps(['a', 'b'], ['a']),
        { uses: true, columnsUsed: 1, full: false }
    );

    on('Ainult b', J.indexHelps(['a', 'b'], ['b']).uses, false);
    on('Täielik', J.indexHelps(['a', 'b'], ['a', 'b']).full, true);
    on('A ja C', J.indexHelps(['a', 'b', 'c'], ['a', 'c']).columnsUsed, 1);

    const month = await J.indexUsed(
        pool,
        'MONTH(starts_at) = ?',
        [3]
    );

    const range = await J.indexUsed(
        pool,
        'starts_at >= ? AND starts_at < ?',
        ['2026-03-01', '2026-04-01']
    );

    const like = await J.indexUsed(
        pool,
        'name LIKE ?',
        ['%kontsert%']
    );

    on('MONTH ei otsi', month.uses, false);
    on('Vahemik', [range.uses, range.key], [true, 'ix_event_starts_at']);
    on('LIKE ei otsi', like.uses, false);

    console.log('Indeksi kasutamine:');

    console.table([
        {
            condition: 'MONTH(starts_at) = 3',
            ...month
        },
        {
            condition: 'Märtsi vahemik',
            ...range
        },
        {
            condition: 'YEAR(starts_at) = 2026',
            ...await J.indexUsed(pool, 'YEAR(starts_at) = ?', [2026])
        },
        {
            condition: 'starts_at > juuni',
            ...await J.indexUsed(pool, 'starts_at > ?', ['2026-06-01'])
        },
        {
            condition: 'starts_at = kuupäev',
            ...await J.indexUsed(
                pool,
                'starts_at = ?',
                ['2026-03-15 19:00:00']
            )
        }
    ]);

    async function explain(sql) {
        const [[row]] = await pool.query('EXPLAIN ' + sql);

        return row;
    }

    const p1 = await explain(
        "SELECT id FROM event WHERE name LIKE '%kontsert%'"
    );

    const p2 = await explain(
        "SELECT id FROM event WHERE starts_at > '2026-06-01' " +
        'ORDER BY starts_at LIMIT 10'
    );

    const p3 = await explain(
        'SELECT id FROM event ORDER BY price LIMIT 10'
    );

    const p4 = await explain(
        'SELECT id FROM event WHERE YEAR(starts_at) = 2026'
    );

    on('LIKE täisskaneering', J.explainPlan(p1).ok, false);
    on('ALL või index', ['ALL', 'index'].includes(p1.type), true);
    on('Vahemik sobib', J.explainPlan(p2).ok, true);
    on('Filesort puudub', String(p2.Extra ?? '').includes('filesort'), false);
    on('Price sort', J.explainPlan(p3).ok, false);

    on(
        'YEAR: key olemas, aga otsingut pole',
        [Boolean(p4.key), J.explainPlan(p4).ok],
        [true, false]
    );

    console.log('EXPLAIN:');

    console.table(
        [
            ['LIKE', p1],
            ['starts_at', p2],
            ['price', p3],
            ['YEAR', p4]
        ].map(([name, row]) => ({
            query: name,
            type: row.type,
            key: row.key,
            rows: row.rows,
            extra: row.Extra,
            ok: J.explainPlan(row).ok
        }))
    );

    on(
        'Type index hoiatus',
        J.explainPlan({
            type: 'index',
            key: 'ix',
            rows: 100
        }).warnings[0].includes('type=index'),
        true
    );

    on(
        'Filesort hoiatus',
        J.explainPlan({
            type: 'ref', key: 'ix', Extra: 'Using filesort'
        }).ok,
        false
    );

    on(
        'Temporary hoiatus',
        J.explainPlan({
            type: 'ref', key: 'ix', Extra: 'Using temporary'
        }).ok,
        false
    );

    on(
        'Ref korras',
        J.explainPlan({
            type: 'ref', key: 'ix', Extra: ''
        }).ok,
        true
    );

    const one = await clock(() =>
        pool.query(J.COMBINED_QUERY)
    );

    const three = await clock(async () => {
        await pool.query('SELECT COUNT(*) FROM event');

        await pool.query(
            'SELECT COUNT(*) FROM event WHERE starts_at > NOW()'
        );

        await pool.query(
            'SELECT COALESCE(SUM(seat_count), 0) FROM event'
        );
    });

    const combined = one.rows[0][0];

    on('Viis välja', Object.keys(combined).length, 5);

    on(
        'Tulevased ja toimunud',
        Number(combined.upcoming) + Number(combined.past),
        Number(combined.events)
    );

    console.log('Koondpäring:');
    console.table(combined);

    console.table({
        oneQueryMs: one.ms.toFixed(2),
        threeQueriesMs: three.ms.toFixed(2)
    });

    const cleaned = await cleanTests(pool);

    on('Ajutised read eemaldatud', cleaned, N);
} finally {
    await cleanTests(pool);
    await pool.end();
}

finish();