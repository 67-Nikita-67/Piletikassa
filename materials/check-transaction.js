import { makeTestPool, cleanOrders } from './c09-db.js';

import {
    buy, buyWRONG, buyMany,
    translateError, orderLocks,
    ERROR_CODES, TX_BEGIN
} from '../db/transaction.js';

import { createCheck, errorCode } from './c09-check.js';

const { on, finish } = createCheck();

const pool = makeTestPool();
const BUYERS = 100;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const together = action => Promise.allSettled(
    Array.from({ length: BUYERS }, () => action())
);

function stats(results) {
    return {
        success: results.filter(r => r.status === 'fulfilled' && r.value.ok).length,
        refused: results.filter(r => r.status === 'fulfilled' && !r.value.ok).length,
        throws: results.filter(r => r.status === 'rejected').length
    };
}

try {
    const [[user]] = await pool.query(
        'SELECT id FROM user ORDER BY id LIMIT 1'
    );

    const [seatRows] = await pool.query(
        'SELECT id FROM seat ORDER BY id LIMIT 12'
    );

    const seats = seatRows.map(row => row.id);

    const input = {
        userId: user.id,
        seatId: seats[0]
    };

    async function sold(ids = [input.seatId]) {
        const [[row]] = await pool.query(
            'SELECT COUNT(*) AS n FROM ticket WHERE seat_id IN (?)',
            [ids]
        );

        return Number(row.n);
    }

    await cleanOrders(pool);

    const wrong = await together(() => buyWRONG(pool, input));
    const wrongStats = stats(wrong);
    const wrongSold = await sold();

    on('UNIQUE kaitseb', wrongSold, 1);
    on('Vale kood viskab', wrongStats.throws > 0, true);

    on(
        'Duplikaat',
        translateError(wrong.find(r => r.status === 'rejected')?.reason).kind,
        'duplicate'
    );

    await cleanOrders(pool);

    const denial = await errorCode(() =>
        pool.query('ALTER TABLE ticket DROP INDEX uq_ticket_seat')
    );

    on('Võõrvõti vajab indeksit', denial, 'ER_DROP_INDEX_FK');

    if (denial !== 'ER_DROP_INDEX_FK') {
        throw new Error('Indeksi katse ebaõnnestus');
    }

    await pool.query(
        'ALTER TABLE ticket ADD KEY ix_temp_seat (seat_id)'
    );

    let withoutStats;
    let withoutSold;

    await pool.query(
        'ALTER TABLE ticket DROP INDEX uq_ticket_seat'
    );

    try {
        const without = await together(
            () => buyWRONG(pool, input)
        );

        withoutStats = stats(without);
        withoutSold = await sold();

        on('Topeltmüük ilma UNIQUE-ta', withoutSold > 1, true);
    } finally {
        await cleanOrders(pool);

        await pool.query(
            'ALTER TABLE ticket ADD UNIQUE KEY uq_ticket_seat (seat_id)'
        );

        await pool.query(
            'ALTER TABLE ticket DROP INDEX ix_temp_seat'
        );
    }

    const correct = await together(() => buy(pool, input));

    const correctSold = await sold();
    const correctStats = stats(correct);

    on('Õige müük', correctSold, 1);
    on('Üks õnnestus', correctStats.success, 1);
    on('99 keeldumist', correctStats.refused, BUYERS - 1);
    on('Erindeid pole', correctStats.throws, 0);

    on(
        'Keeldumise põhjus',
        correct.find(r => r.value && !r.value.ok).value.reason,
        'koht on müüdud'
    );

    console.table([
        { kind: 'buyWRONG + UNIQUE', sold: wrongSold, ...wrongStats },
        { kind: 'buyWRONG no UNIQUE', sold: withoutSold, ...withoutStats },
        { kind: 'buy FOR UPDATE', sold: correctSold, ...correctStats }
    ]);

    console.log('Indeksi eemaldamine:', denial);

    // Kontrollime, kas buy() hoiab päriselt koha lukus.
    await cleanOrders(pool);

    const gap = await pool.getConnection();
    const prober = await pool.getConnection();

    let lockSeen;
    let heldAnswer;

    async function waitForLock() {
        for (let i = 0; i < 150; i++) {
            await wait(20);

            const [[row]] = await pool.query(`
                SELECT COUNT(*) AS n
                FROM information_schema.innodb_trx
                WHERE trx_state = 'LOCK WAIT'
            `);

            if (Number(row.n) > 0) return;
        }

        throw new Error('Lukku ei tuvastatud');
    }

    try {
        await gap.beginTransaction();

        await gap.execute(
            'SELECT id FROM ticket WHERE seat_id = ? FOR UPDATE',
            [input.seatId]
        );

        const held = buy(pool, input);
        held.catch(() => {});

        await waitForLock();

        await prober.beginTransaction();

        lockSeen = await errorCode(() =>
            prober.execute(
                'SELECT id FROM seat WHERE id = ? FOR SHARE NOWAIT',
                [input.seatId]
            )
        );

        await prober.rollback();
        await gap.rollback();

        heldAnswer = (await held).ok;
    } finally {
        await prober.rollback();
        await gap.rollback();

        prober.release();
        gap.release();
    }

    on('FOR UPDATE lukk', lockSeen, 'ER_LOCK_NOWAIT');
    on('Ootel ost lõpetas', heldAnswer, true);

    console.log('Koha lukk:', lockSeen);

    const duplicate = translateError({
        code: 'ER_DUP_ENTRY',
        sqlMessage: "Duplicate entry for key 'uq_ticket_seat'"
    });

    on('Duplicate HTTP', duplicate.http, 409);
    on('Duplicate seat', duplicate.field, 'seat');

    on(
        'Duplicate email',
        translateError({
            code: 'ER_DUP_ENTRY',
            sqlMessage: "Duplicate entry for key 'uq_user_email'"
        }).field,
        'email'
    );

    const codes = {
        ER_NO_REFERENCED_ROW_2: 422,
        ER_ROW_IS_REFERENCED_2: 409,
        ER_CHECK_CONSTRAINT_VIOLATED: 422,
        ER_DATA_TOO_LONG: 422,
        SOMETHING_ELSE: 500
    };

    for (const [code, http] of Object.entries(codes)) {
        on(code, translateError({ code }).http, http);
    }

    on('Deadlock retry', translateError({ code: 'ER_LOCK_DEADLOCK' }).retryable, true);
    on('Deadlock HTTP', translateError({ code: 'ER_LOCK_DEADLOCK' }).http, 409);
    on('Duplicate retry', duplicate.retryable, false);

    on(
        'HTTP koodid',
        Object.values(ERROR_CODES).every(v => v.http >= 400 && v.http < 600),
        true
    );

    console.table(
        Object.entries(ERROR_CODES).map(([code, value]) => ({
            code,
            ...value
        }))
    );

    on('Lukkude järjekord', orderLocks([5, 2, 9, 2]), [2, 5, 9]);
    on('Juba sorteeritud', orderLocks([1, 2, 3]), [1, 2, 3]);

    await cleanOrders(pool);

    const two = await buyMany(pool, {
        userId: user.id,
        seatIds: [seats[2], seats[1]]
    });

    on(
        'Kaks kohta',
        [two.ok, await sold([seats[1], seats[2]])],
        [true, 2]
    );

    const half = await buyMany(pool, {
        userId: user.id,
        seatIds: [seats[3], seats[2]]
    });

    on(
        'Kõik või mitte midagi',
        [half.ok, await sold([seats[3]])],
        [false, 0]
    );

    // Vastassuunas ostud.
    await pool.query(
        "SET GLOBAL innodb_monitor_enable = 'lock_deadlocks'"
    );

    async function deadlocks() {
        const [[row]] = await pool.query(
            "SELECT COUNT AS n FROM information_schema.INNODB_METRICS " +
            "WHERE NAME = 'lock_deadlocks'"
        );

        return Number(row.n);
    }

    const before = await deadlocks();

    let crossThrows = 0;
    let crossSold = 0;

    for (let round = 0; round < 3; round++) {
        await cleanOrders(pool);

        const pairs = [
            [seats[1], seats[2]],
            [seats[3], seats[4]],
            [seats[5], seats[6]],
            [seats[7], seats[8]],
            [seats[9], seats[10]]
        ];

        const answers = await Promise.allSettled(
            pairs.flatMap(([a, b]) => [
                buyMany(pool, { userId: user.id, seatIds: [a, b] }),
                buyMany(pool, { userId: user.id, seatIds: [b, a] })
            ])
        );

        crossThrows += answers.filter(r => r.status === 'rejected').length;
        crossSold += await sold(pairs.flat());
    }

    const crossDeadlocks = await deadlocks() - before;

    on('Vastassuunas visked', crossThrows, 0);
    on('Müüdud kohad', crossSold, 30);
    on('Ummikseisud', crossDeadlocks, 0);

    console.table({
        crossThrows,
        crossSold,
        crossDeadlocks
    });

    // Tekitame ummikseisu ja kontrollime terve tehingu kordamist.
    await cleanOrders(pool);

    const heavy = await pool.getConnection();

    let heavyGot;
    let victimAnswer;

    try {
        await heavy.beginTransaction();

        for (let i = 0; i < 10; i++) {
            await heavy.execute(
                'INSERT INTO orders (user_id, state) VALUES (?, ?)',
                [user.id, 'paid']
            );
        }

        await heavy.execute(
            'SELECT id FROM seat WHERE id = ? FOR UPDATE',
            [seats[2]]
        );

        const pending = buyMany(pool, {
            userId: user.id,
            seatIds: [seats[1], seats[2]]
        });

        pending.catch(() => {});

        await waitForLock();

        heavyGot = await heavy.execute(
            'SELECT id FROM seat WHERE id = ? FOR UPDATE',
            [seats[1]]
        ).then(() => 'lukk saadi', e => e.code);

        await heavy.rollback();

        victimAnswer = await pending.then(
            value => value.ok,
            error => error.code
        );
    } finally {
        await heavy.rollback();
        heavy.release();
    }

    on(
        'Terve tehingu kordamine',
        [heavyGot, victimAnswer],
        ['lukk saadi', true]
    );

    console.log('Ummikseisu ohvri katse:', heavyGot, victimAnswer);

    on('HTTP väljaspool', TX_BEGIN.outside.includes('HTTP-päring'), true);
    on('Lukk sees', TX_BEGIN.inside.includes('SELECT ... FOR UPDATE'), true);

    await cleanOrders(pool);

    const holder = await pool.getConnection();

    let waited;

    try {
        await holder.beginTransaction();

        await holder.execute(
            'SELECT id FROM seat WHERE id = ? FOR UPDATE',
            [input.seatId]
        );

        const start = performance.now();

        const pending = buy(pool, input);

        pending.catch(() => {});

        await wait(300);
        await holder.rollback();
        await pending;

        waited = Math.round(performance.now() - start);
    } finally {
        await holder.rollback();
        holder.release();
    }

    on('300 ms luku ootamine', waited > 250, true);

    const [[timeout]] = await pool.query(
        'SELECT @@innodb_lock_wait_timeout AS seconds'
    );

    console.log('Teine ostja ootas:', waited, 'ms');
    console.log('innodb_lock_wait_timeout:', timeout.seconds);

    const tooLong = await errorCode(() =>
        pool.execute(
            'UPDATE user SET name = ? WHERE id = ?',
            ['x'.repeat(200), user.id]
        )
    );

    console.log('Liiga pikk väärtus:', tooLong, translateError({ code: tooLong }));
} finally {
    await cleanOrders(pool);
    await pool.end();
}

finish();