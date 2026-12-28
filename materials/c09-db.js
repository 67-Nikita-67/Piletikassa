import mysql from 'mysql2/promise';

export const SETTINGS = {
    host: '127.0.0.1',
    port: 3309,
    user: 'root',
    password: 'kursus',
    database: 'piletikassa_c09',
    dateStrings: true,
    allowPublicKeyRetrieval: true
};

export function makeTestPool(options = {}) {
    return mysql.createPool({
        ...SETTINGS,
        waitForConnections: true,
        connectionLimit: 30,
        ...options
    });
}

export function makeTestConn() {
    return mysql.createConnection(SETTINGS);
}

export async function reset(conn) {
    const [[row]] = await conn.query(
        'SELECT DATABASE() AS db'
    );

    if (row.db !== 'piletikassa_c09') {
        throw new Error('Vale testandmebaas');
    }

    const [tables] = await conn.query('SHOW TABLES');

    const names = tables.map(row => Object.values(row)[0]);

    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    try {
        for (const name of names) {
            await conn.query(
                'DROP TABLE IF EXISTS ' + mysql.escapeId(name)
            );
        }
    } finally {
        await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    }

    return names.length;
}

export async function cleanOrders(pool) {
    await pool.query('DELETE FROM ticket');
    await pool.query('DELETE FROM orders');
}

export const TEST_PREFIX = 'Proovisündmus ';

export async function fillForTest(pool, n = 2000) {
    const [[user]] = await pool.query(
        'SELECT id FROM user ORDER BY id LIMIT 1'
    );

    const [[venue]] = await pool.query(
        'SELECT id FROM venue ORDER BY id LIMIT 1'
    );

    const rows = Array.from({ length: n }, (_, i) => [
        venue.id,
        user.id,
        TEST_PREFIX + String(i).padStart(5, '0'),
        '2026-' + String(i % 12 + 1).padStart(2, '0') +
            '-15 19:00:00',
        i % 400 + 1,
        (i % 90 + 10).toFixed(2)
    ]);

    await pool.query(
        'INSERT INTO event ' +
        '(venue_id, organizer_id, name, starts_at, seat_count, price) VALUES ?',
        [rows]
    );

    return n;
}

export async function cleanTests(pool) {
    const [result] = await pool.execute(
        'DELETE FROM event WHERE name LIKE ?',
        [TEST_PREFIX + '%']
    );

    return result.affectedRows;
}

export async function warmUp(pool, times = 5) {
    for (let i = 0; i < times; i++) {
        await pool.query('SELECT 1');
    }
}

export async function clock(action) {
    const start = performance.now();

    const rows = await action();

    return {
        rows,
        ms: performance.now() - start
    };
}