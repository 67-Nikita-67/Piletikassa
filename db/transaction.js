import {
    orderLocks,
    retryOnDeadlock
} from '../materials/c09-retry.js';

export { orderLocks };

export const ERROR_CODES = {
    ER_DUP_ENTRY: {
        http: 409,
        kind: 'duplicate'
    },

    ER_NO_REFERENCED_ROW_2: {
        http: 422,
        kind: 'reference'
    },

    ER_ROW_IS_REFERENCED_2: {
        http: 409,
        kind: 'conflict'
    },

    ER_CHECK_CONSTRAINT_VIOLATED: {
        http: 422,
        kind: 'invalid'
    },

    ER_DATA_TOO_LONG: {
        http: 422,
        kind: 'invalid'
    },

    ER_LOCK_DEADLOCK: {
        http: 409,
        kind: 'deadlock',
        retryable: true
    },

    ER_LOCK_WAIT_TIMEOUT: {
        http: 409,
        kind: 'timeout',
        retryable: true
    }
};

export function translateError(error) {
    const code = error?.code;

    const result = {
        http: 500,
        kind: 'server',
        retryable: false,
        ...(ERROR_CODES[code] ?? {})
    };

    if (code === 'ER_DUP_ENTRY') {
        const message = error.sqlMessage ?? '';

        if (message.includes('uq_ticket_seat')) {
            result.field = 'seat';
        } else if (message.includes('uq_user_email')) {
            result.field = 'email';
        }
    }

    return result;
}

export const TX_BEGIN = {
    inside: [
        'SELECT ... FOR UPDATE',
        'INSERT',
        'UPDATE',
        'DELETE'
    ],

    outside: [
        'HTTP-päring',
        'SMTP',
        'makseteenuse ootamine'
    ]
};

export async function buyWRONG(pool, { userId, seatId }) {
    const [tickets] = await pool.execute(
        'SELECT id FROM ticket WHERE seat_id = ?',
        [seatId]
    );

    if (tickets.length) {
        return { ok: false, reason: 'koht on müüdud' };
    }

    // Tahtlikult vale näide võidujooksu mõõtmiseks.
    await new Promise(resolve => setTimeout(resolve, 100));

    const [order] = await pool.execute(
        'INSERT INTO orders (user_id, state) VALUES (?, ?)',
        [userId, 'paid']
    );

    await pool.execute(
        'INSERT INTO ticket (order_id, seat_id) VALUES (?, ?)',
        [order.insertId, seatId]
    );

    return {
        ok: true,
        orderId: order.insertId
    };
}

async function transaction(pool, userId, seatIds) {
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        for (const id of seatIds) {
            const [rows] = await conn.execute(
                'SELECT id FROM seat WHERE id = ? FOR UPDATE',
                [id]
            );

            if (!rows.length) {
                await conn.rollback();

                return {
                    ok: false,
                    reason: 'kohta ei leitud'
                };
            }
        }

        for (const id of seatIds) {
            const [rows] = await conn.execute(
                'SELECT id FROM ticket WHERE seat_id = ?',
                [id]
            );

            if (rows.length) {
                await conn.rollback();

                return {
                    ok: false,
                    reason: 'koht on müüdud'
                };
            }
        }

        const [order] = await conn.execute(
            'INSERT INTO orders (user_id, state) VALUES (?, ?)',
            [userId, 'paid']
        );

        for (const id of seatIds) {
            await conn.execute(
                'INSERT INTO ticket (order_id, seat_id) VALUES (?, ?)',
                [order.insertId, id]
            );
        }

        await conn.commit();

        return {
            ok: true,
            orderId: order.insertId
        };
    } catch (error) {
        await conn.rollback();

        const result = translateError(error);

        if (result.kind === 'duplicate') {
            return {
                ok: false,
                reason: 'koht on müüdud'
            };
        }

        throw error;
    } finally {
        conn.release();
    }
}

export async function buyMany(pool, { userId, seatIds }) {
    const ids = orderLocks(seatIds);

    if (!ids.length) {
        return {
            ok: false,
            reason: 'kohad puuduvad'
        };
    }

    return retryOnDeadlock(
        () => transaction(pool, userId, ids),
        {
            retryable: error => translateError(error).retryable
        }
    );
}

export function buy(pool, { userId, seatId }) {
    return buyMany(pool, {
        userId,
        seatIds: [seatId]
    });
}