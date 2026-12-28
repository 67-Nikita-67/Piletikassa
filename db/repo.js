const SELECT = `
    SELECT e.id, e.name, e.starts_at,
           e.seat_count, e.price,
           v.name AS venue_name,
           v.city AS venue_city
    FROM event e
    JOIN venue v ON v.id = e.venue_id
`;

const SORTS = {
    name: 'e.name',
    price: 'e.price',
    starts_at: 'e.starts_at',
    startsAt: 'e.starts_at',
    seatCount: 'e.seat_count'
};

const FIELDS = {
    name: 'name',
    price: 'price',
    startsAt: 'starts_at',
    seatCount: 'seat_count',
    venueId: 'venue_id',
    organizerId: 'organizer_id'
};

export function rowToEvent(row) {
    if (!row) return null;

    return {
        id: row.id,
        name: row.name,
        startsAt: row.starts_at,
        seatCount: row.seat_count,
        price: Number(row.price),
        venue: {
            name: row.venue_name,
            city: row.venue_city
        }
    };
}

function searchCondition(search) {
    if (!search) {
        return { sql: '', params: [] };
    }

    const value = '%' + search + '%';

    return {
        sql: ' WHERE (e.name LIKE ? OR v.name LIKE ?)',
        params: [value, value]
    };
}

export function createEventRepo(pool) {
    const repo = {
        async findAll({
            search = '',
            sort = 'starts_at',
            dir = 'ASC',
            page = 1,
            per = 20
        } = {}) {
            const field = Object.hasOwn(SORTS, sort)
                ? SORTS[sort]
                : SORTS.starts_at;

            const direction =
                String(dir).toUpperCase() === 'DESC'
                    ? 'DESC'
                    : 'ASC';

            per = Math.min(100, Math.max(1, Math.trunc(Number(per) || 20)));
            page = Math.max(1, Math.trunc(Number(page) || 1));

            const filter = searchCondition(search);

            const [rows] = await pool.execute(
                SELECT + filter.sql +
                ' ORDER BY ' + field + ' ' + direction +
                ', e.id ASC LIMIT ? OFFSET ?',
                [...filter.params, per, (page - 1) * per]
            );

            return rows.map(rowToEvent);
        },

        async readTotal({ search = '' } = {}) {
            const filter = searchCondition(search);

            const [[row]] = await pool.execute(
                'SELECT COUNT(*) AS n FROM event e ' +
                'JOIN venue v ON v.id = e.venue_id' +
                filter.sql,
                filter.params
            );

            return Number(row.n);
        },

        async findById(id) {
            const [rows] = await pool.execute(
                SELECT + ' WHERE e.id = ?',
                [id]
            );

            return rowToEvent(rows[0]);
        },

        async add(data) {
            const [result] = await pool.execute(`
                INSERT INTO event
                (venue_id, organizer_id, name, starts_at, seat_count, price)
                VALUES (?, ?, ?, ?, ?, ?)
            `, [
                data.venueId,
                data.organizerId,
                data.name,
                data.startsAt,
                data.seatCount,
                data.price
            ]);

            return repo.findById(result.insertId);
        },

        async update(id, change) {
            const entries = Object.entries(change)
                .filter(([key]) => Object.hasOwn(FIELDS, key));

            if (entries.length) {
                const sql = entries
                    .map(([key]) => FIELDS[key] + ' = ?')
                    .join(', ');

                await pool.execute(
                    'UPDATE event SET ' + sql + ' WHERE id = ?',
                    [...entries.map(([, value]) => value), id]
                );
            }

            return repo.findById(id);
        },

        async remove(id) {
            const [result] = await pool.execute(
                'DELETE FROM event WHERE id = ?',
                [id]
            );

            return result.affectedRows > 0;
        }
    };

    return repo;
}