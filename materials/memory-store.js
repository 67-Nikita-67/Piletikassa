export function createMemoryStore(initial) {
    let rows = structuredClone(initial);
    let orders = [];
    let nextId = 7001;

    return {
        async findAll({ search = '' } = {}) {
            const query = search.toLowerCase();

            return rows.filter(row =>
                row.name.toLowerCase().includes(query)
            );
        },

        async findById(id) {
            return rows.find(row => row.id === id) ?? null;
        },

        async update(id, change) {
            const row = rows.find(x => x.id === id);

            if (!row) {
                return null;
            }

            for (const [key, value] of Object.entries(change)) {
                if (key !== 'id') {
                    row[key] = value;
                }
            }

            return row;
        },

        async addOrder({ event, qty }) {
            const row = rows.find(x => x.id === event);

            row.sold += qty;

            const order = {
                id: nextId++,
                event,
                qty,
                createdAt: new Date().toISOString()
            };

            orders.push(order);

            return order;
        },

        async orders() {
            return orders;
        },

        async reset() {
            rows = structuredClone(initial);
            orders = [];
            nextId = 7001;
        }
    };
}

export function createCountingStore(base) {
    const calls = [];
    const wrapped = {};

    for (const [name, fn] of Object.entries(base)) {
        wrapped[name] = async (...args) => {
            calls.push({
                name,
                a: args
            });

            return fn(...args);
        };
    }

    wrapped.calls = calls;

    wrapped.callsNamed = name =>
        calls.filter(call => call.name === name).length;

    return wrapped;
}