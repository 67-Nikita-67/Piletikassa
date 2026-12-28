export async function eventsJoin(pool, counter) {
    const [rows] = await pool.execute(`
        SELECT e.id, e.name, e.seat_count,
               COUNT(t.id) AS sold,
               e.seat_count - COUNT(t.id) AS free
        FROM event e
        LEFT JOIN seat s ON s.event_id = e.id
        LEFT JOIN ticket t ON t.seat_id = s.id
        GROUP BY e.id, e.name, e.seat_count
        ORDER BY e.id
    `);

    counter.queries++;

    return rows.map(row => ({
        ...row,
        sold: Number(row.sold),
        free: Number(row.free)
    }));
}