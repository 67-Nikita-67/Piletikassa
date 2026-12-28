import mysql from 'mysql2/promise';

export { readSettings } from '../materials/c09-settings.js';

export function makePool(settings, { size = 4 } = {}) {
    return mysql.createPool({
        ...settings,
        connectionLimit: size,
        waitForConnections: true,
        queueLimit: 100,
        dateStrings: true
    });
}

export async function readEvent(pool, id) {
    const [rows] = await pool.execute(
        'SELECT * FROM event WHERE id = ?',
        [id]
    );

    return rows[0] ?? null;
}

export const SORTABLE = [
    'name',
    'price',
    'starts_at',
    'seat_count'
];

export function buildOrderBy(field, dir = 'ASC') {
    if (!SORTABLE.includes(field)) {
        throw new RangeError('Tundmatu sorteerimisväli');
    }

    const direction =
        String(dir).toUpperCase() === 'DESC'
            ? 'DESC'
            : 'ASC';

    return 'ORDER BY ' + field + ' ' +
        direction + ', id ASC';
}

export function inClause(col, vals) {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(col)) {
        throw new RangeError('Vigane veerg');
    }

    if (!vals.length) {
        return {
            sql: '1 = 0',
            param: []
        };
    }

    return {
        sql: col + ' IN (' +
            vals.map(() => '?').join(', ') + ')',
        param: vals
    };
}

export function updateResult(result) {
    return {
        found: result.affectedRows,
        changed: result.changedRows,
        existing: result.affectedRows > 0
    };
}