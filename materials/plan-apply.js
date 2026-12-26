export function apply(rows, plan) {
    const free = row => row.seats - row.sold;

    let result = rows;

    if (plan.search) {
        const query = plan.search.toLowerCase();

        result = result.filter(row =>
            row.name.toLowerCase().includes(query) ||
            row.venue.toLowerCase().includes(query)
        );
    }

    const f = plan.filters;

    if (f.venue) {
        result = result.filter(row => row.venue === f.venue);
    }

    if (f.min_price !== undefined) {
        result = result.filter(row => row.price >= f.min_price);
    }

    if (f.max_price !== undefined) {
        result = result.filter(row => row.price <= f.max_price);
    }

    if (f.free_at_least !== undefined) {
        result = result.filter(
            row => free(row) >= f.free_at_least
        );
    }

    const total = result.length;

    const { field, dir } = plan.sort;

    const key = row =>
        field === 'free' ? free(row) : row[field];

    result = [...result].sort((a, b) => {
        const x = key(a);
        const y = key(b);

        if (x === y) {
            return a.id - b.id;
        }

        return (x > y ? 1 : -1) * dir;
    });

    return {
        total,
        page: plan.page,
        per: plan.per,
        pages: Math.max(1, Math.ceil(total / plan.per)),

        rows: result.slice(
            plan.offset,
            plan.offset + plan.per
        )
    };
}