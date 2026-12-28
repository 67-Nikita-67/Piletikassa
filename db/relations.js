import { inClause } from './conn.js';

export { eventsJoin } from './events-join.js';

export async function eventsN1(pool, counter) {
    const [events] = await pool.query(`
        SELECT id, name, seat_count
        FROM event ORDER BY id
    `);

    counter.queries++;

    const result = [];

    for (const event of events) {
        const [[row]] = await pool.execute(`
            SELECT COUNT(t.id) AS sold
            FROM seat s
            JOIN ticket t ON t.seat_id = s.id
            WHERE s.event_id = ?
        `, [event.id]);

        counter.queries++;

        const sold = Number(row.sold);

        result.push({
            ...event,
            sold,
            free: event.seat_count - sold
        });
    }

    return result;
}

export async function eventsTwoQueries(pool, counter) {
    const [events] = await pool.query(`
        SELECT id, name, seat_count
        FROM event ORDER BY id
    `);

    counter.queries++;

    const condition = inClause(
        'event_id',
        events.map(event => event.id)
    );

    const [sales] = await pool.execute(
        'SELECT s.event_id, COUNT(t.id) AS sold ' +
        'FROM seat s JOIN ticket t ON t.seat_id = s.id ' +
        'WHERE ' + condition.sql +
        ' GROUP BY s.event_id',
        condition.param
    );

    counter.queries++;

    const map = new Map(
        sales.map(row => [row.event_id, Number(row.sold)])
    );

    return events.map(event => ({
        ...event,
        sold: map.get(event.id) ?? 0,
        free: event.seat_count - (map.get(event.id) ?? 0)
    }));
}

export async function bloat(pool, userId) {
    const [[row]] = await pool.execute(`
        SELECT COUNT(*) AS counted,
               COUNT(DISTINCT o.id) AS orders,
               COUNT(DISTINCT e.id) AS events
        FROM user u
        LEFT JOIN orders o ON o.user_id = u.id
        LEFT JOIN event e ON e.organizer_id = u.id
        WHERE u.id = ?
    `, [userId]);

    return {
        counted: Number(row.counted),
        orders: Number(row.orders),
        events: Number(row.events)
    };
}

export const CHOICE = {
    join: {
        fits: 'koondandmed ja üks-ühele seosed',
        bad_for: 'palju korduvaid vanema välju',
        queries: 1
    },

    two_queries: {
        fits: 'palju seotud alamkirjeid',
        bad_for: 'lihtne üks-ühele seos',
        queries: 2
    },

    n_plus_1: {
        fits: 'mitte kunagi',
        bad_for: 'suured nimekirjad',
        queries: 'N+1'
    }
};

export function suggestStrategy({
    relationKind,
    parentFields = 0,
    childrenAvg = 0
}) {
    if (
        relationKind === 'one_to_many' &&
        parentFields * childrenAvg > 100
    ) {
        return 'two_queries';
    }

    return 'join';
}