function pageOptions({
    page = 1,
    per = 20
} = {}) {
    return {
        page: Math.max(1, Math.trunc(Number(page) || 1)),
        per: Math.min(
            100,
            Math.max(1, Math.trunc(Number(per) || 20))
        )
    };
}

export async function listWRONG(pool, options = {}) {
    const { page, per } = pageOptions(options);

    const [all] = await pool.query(
        'SELECT * FROM event ORDER BY starts_at, id'
    );

    const search = String(options.search ?? '').toLowerCase();

    const filtered = all.filter(row =>
        row.name.toLowerCase().includes(search)
    );

    return {
        total: filtered.length,
        rows: filtered.slice(
            (page - 1) * per,
            page * per
        )
    };
}

export async function list(pool, options = {}) {
    const { page, per } = pageOptions(options);

    const search = '%' + (options.search ?? '') + '%';

    const [[total]] = await pool.execute(
        'SELECT COUNT(*) AS n FROM event WHERE name LIKE ?',
        [search]
    );

    const [rows] = await pool.execute(`
        SELECT * FROM event
        WHERE name LIKE ?
        ORDER BY starts_at, id
        LIMIT ? OFFSET ?
    `, [
        search,
        per,
        (page - 1) * per
    ]);

    return {
        total: Number(total.n),
        rows
    };
}

export function cursorQuery({
    afterStart,
    afterId,
    per = 20
} = {}) {
    per = pageOptions({ per }).per;

    if (afterStart !== undefined && afterId !== undefined) {
        return {
            sql: `
                SELECT * FROM event
                WHERE starts_at > ?
                   OR (starts_at = ? AND id > ?)
                ORDER BY starts_at, id
                LIMIT ?
            `,
            param: [
                afterStart,
                afterStart,
                afterId,
                per
            ]
        };
    }

    return {
        sql: `
            SELECT * FROM event
            ORDER BY starts_at, id
            LIMIT ?
        `,
        param: [per]
    };
}

export function indexHelps(indexColumns, queryColumns) {
    let columnsUsed = 0;

    for (const column of indexColumns) {
        if (!queryColumns.includes(column)) {
            break;
        }

        columnsUsed++;
    }

    return {
        uses: columnsUsed > 0,
        columnsUsed,
        full: columnsUsed === indexColumns.length
    };
}

export async function indexUsed(pool, condition, params = []) {
    const allowed = [
        'MONTH(starts_at) = ?',
        'YEAR(starts_at) = ?',
        'starts_at >= ? AND starts_at < ?',
        'starts_at > ?',
        'starts_at = ?',
        'starts_at BETWEEN ? AND ?',
        'name LIKE ?'
    ];

    if (!allowed.includes(condition)) {
        throw new RangeError('Tundmatu tingimus');
    }

    const [[row]] = await pool.execute(
        'EXPLAIN SELECT id FROM event WHERE ' + condition,
        params
    );

    return {
        uses: Boolean(row.key) &&
            !['ALL', 'index'].includes(row.type),
        type: row.type,
        key: row.key,
        rows: row.rows
    };
}

export function explainPlan(row) {
    const warnings = [];

    if (row.type === 'ALL') {
        warnings.push('type=ALL: terve tabeli lugemine');
    }

    if (row.type === 'index') {
        warnings.push('type=index: terve indeksi lugemine');
    }

    const extra = String(row.Extra ?? '').toLowerCase();

    if (extra.includes('filesort')) {
        warnings.push('Using filesort');
    }

    if (extra.includes('temporary')) {
        warnings.push('Using temporary');
    }

    return {
        ok: warnings.length === 0,
        warnings
    };
}

export const COMBINED_QUERY = `
    SELECT
        COUNT(*) AS events,
        COALESCE(SUM(
            CASE WHEN starts_at > NOW() THEN 1 ELSE 0 END
        ), 0) AS upcoming,
        COALESCE(SUM(
            CASE WHEN starts_at <= NOW() THEN 1 ELSE 0 END
        ), 0) AS past,
        COALESCE(SUM(seat_count), 0) AS seats,
        COALESCE(AVG(price), 0) AS average_price
    FROM event
`;