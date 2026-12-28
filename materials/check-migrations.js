import { makeTestConn, reset } from './c09-db.js';
import { migrate, seed, MIGRATIONS } from '../db/migrations.js';
import { createCheck, errorCode } from './c09-check.js';

const { on, finish } = createCheck();

const conn = await makeTestConn();

try {
    console.log('Lähtestatud tabeleid:', await reset(conn));

    const first = await migrate(conn);
    const second = await migrate(conn);

    console.log('Esimene migratsioon:', first);
    console.log('Teine migratsioon:', second);

    on('Kõik migratsioonid', first.ran, [1, 2]);
    on('Algversioon', first.before, 0);
    on('Teine jooks', second.ran, []);
    on('Lõppversioon', second.after, 2);

    const [tables] = await conn.query('SHOW TABLES');
    const names = tables.map(r => Object.values(r)[0]);

    for (const name of [
        'user', 'venue', 'event', 'seat',
        'orders', 'ticket', 'hold', 'schema_version'
    ]) {
        on('Tabel ' + name, names.includes(name), true);
    }

    const [versions] = await conn.query(
        'SELECT v, name FROM schema_version'
    );

    on('Versioonid', versions.length, MIGRATIONS.length);

    async function counts() {
        const result = [];

        for (const table of ['user', 'venue', 'event', 'seat']) {
            const [[row]] = await conn.query(
                'SELECT COUNT(*) AS n FROM ' + table
            );

            result.push(Number(row.n));
        }

        return result;
    }

    await seed(conn);
    const once = await counts();

    await seed(conn);
    const twice = await counts();

    on('Korduv seed', twice, once);
    on('Algandmed', once, [1, 1, 1, 12]);

    await conn.query('DELETE FROM seat WHERE row_no = 3');

    const deleted = await counts();

    await seed(conn);

    const restored = await counts();

    on('Taastatud kohad', restored, [1, 1, 1, 12]);

    console.table({
        firstSeed: once,
        secondSeed: twice,
        deletedRow: deleted,
        restored
    });

    const [[user]] = await conn.query(
        'SELECT id FROM user LIMIT 1'
    );

    const [[venue]] = await conn.query(
        'SELECT id FROM venue LIMIT 1'
    );

    const [[seat]] = await conn.query(
        'SELECT id FROM seat ORDER BY id LIMIT 1'
    );

    const insertEvent = `
        INSERT INTO event
        (venue_id, organizer_id, name, starts_at, seat_count, price)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    const duplicateEmail = await errorCode(() =>
        conn.execute(
            'INSERT INTO user (email, name, password_hash) VALUES (?, ?, ?)',
            ['organizer@piletikassa.ee', 'X', 'x']
        )
    );

    const badVenue = await errorCode(() =>
        conn.execute(insertEvent, [
            999999, user.id, 'X', '2026-12-01 19:00:00', 10, 5
        ])
    );

    const zeroSeats = await errorCode(() =>
        conn.execute(insertEvent, [
            venue.id, user.id, 'X', '2026-12-01 19:00:00', 0, 5
        ])
    );

    const badPrice = await errorCode(() =>
        conn.execute(insertEvent, [
            venue.id, user.id, 'X', '2026-12-01 19:00:00', 10, -1
        ])
    );

    const [order] = await conn.execute(
        'INSERT INTO orders (user_id, state) VALUES (?, ?)',
        [user.id, 'paid']
    );

    await conn.execute(
        'INSERT INTO ticket (order_id, seat_id) VALUES (?, ?)',
        [order.insertId, seat.id]
    );

    const duplicateSeat = await errorCode(() =>
        conn.execute(
            'INSERT INTO ticket (order_id, seat_id) VALUES (?, ?)',
            [order.insertId, seat.id]
        )
    );

    const deleteUser = await errorCode(() =>
        conn.execute('DELETE FROM user WHERE id = ?', [user.id])
    );

    const deleteSeat = await errorCode(() =>
        conn.execute('DELETE FROM seat WHERE id = ?', [seat.id])
    );

    console.table({
        duplicateEmail,
        badVenue,
        zeroSeats,
        badPrice,
        duplicateSeat,
        deleteUser,
        deleteSeat
    });

    on('Sama e-post', duplicateEmail, 'ER_DUP_ENTRY');
    on('Võõrvõti', badVenue, 'ER_NO_REFERENCED_ROW_2');
    on('Null kohta', zeroSeats, 'ER_CHECK_CONSTRAINT_VIOLATED');
    on('Negatiivne hind', badPrice, 'ER_CHECK_CONSTRAINT_VIOLATED');
    on('Sama koht', duplicateSeat, 'ER_DUP_ENTRY');
    on('Kasutaja kustutamine', deleteUser, 'ER_ROW_IS_REFERENCED_2');
    on('Koha kustutamine', deleteSeat, 'ER_ROW_IS_REFERENCED_2');

    await conn.execute(
        'DELETE FROM orders WHERE id = ?',
        [order.insertId]
    );

    const [[remainingTickets]] = await conn.query(
        'SELECT COUNT(*) AS n FROM ticket'
    );

    console.log('Pileteid pärast ostu kustutamist:', remainingTickets.n);

    const [foreignKeys] = await conn.query(`
        SELECT TABLE_NAME, CONSTRAINT_NAME,
               REFERENCED_TABLE_NAME, DELETE_RULE
        FROM information_schema.REFERENTIAL_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE()
    `);

    console.table(foreignKeys);

    await conn.beginTransaction();

    try {
        const [[event]] = await conn.query(
            'SELECT id FROM event LIMIT 1'
        );

        await conn.execute(
            'DELETE FROM event WHERE id = ?',
            [event.id]
        );

        const [[left]] = await conn.query(
            'SELECT COUNT(*) AS n FROM seat'
        );

        console.log('Kohti pärast sündmuse kustutamist:', left.n);
    } finally {
        await conn.rollback();
    }
} finally {
    await conn.end();
}

finish();