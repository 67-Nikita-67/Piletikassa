export function createStore(initial) {
    let rows = structuredClone(initial);
    let orders = [];
    let nextId = 9001;

    return {
        async events(search = '') {
            const query = search.toLowerCase();

            return rows.filter(row =>
                row.name.toLowerCase().includes(query)
            );
        },

        async event(id) {
            return rows.find(row => row.id === id) ?? null;
        },

        async updateEvent(id, change) {
            const row = rows.find(x => x.id === id);

            if (!row) {
                return null;
            }

            if (change.price !== undefined) {
                row.price = Number(change.price);
            }

            if (change.name !== undefined) {
                row.name = String(change.name);
            }

            return row;
        },

        async orders() {
            return orders;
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

        async removeOrder(id) {
            const index = orders.findIndex(
                order => order.id === id
            );

            if (index < 0) {
                return false;
            }

            orders.splice(index, 1);

            return true;
        },

        async reset() {
            rows = structuredClone(initial);
            orders = [];
            nextId = 9001;
        }
    };
}