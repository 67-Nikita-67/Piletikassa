import { api } from './api.js';

const result = document.querySelector('#result');

const demoOrder = {
    event: 3,
    qty: 2,
    buyer: 'Mari Maasikas',
    email: 'mari@example.ee'
};

function show(value) {
    result.textContent = JSON.stringify(
        value,
        null,
        2
    );

    console.log(value);
}

function bind(id, action) {
    document.getElementById(id)
        .addEventListener('click', async () => {
            result.textContent = 'Laadimine...';

            try {
                show(await action());

            } catch (error) {
                show({
                    status: error.status ?? null,
                    code: error.code ?? 'NETWORK_ERROR',
                    message: error.message,
                    fields: error.fields
                });
            }
        });
}

bind('events', () => api.events());

bind('filter', () => api.events({
    min_price: 15,
    max_price: 30,
    sort: '-price'
}));

bind('page', () => api.events({
    page: 1,
    per: 2
}));

bind('seatmap', async () => {
    const [event, seatmap] = await Promise.all([
        api.event(3),
        api.seatmap(3)
    ]);

    return {
        requests: 2,
        event: event.body,
        seatmap: seatmap.body
    };
});

bind('buy', () =>
    api.buyTickets(demoOrder)
);

bind('invalid', () =>
    api.buyTickets({
        event: -1,
        qty: 0,
        buyer: 'M',
        email: 'x'
    })
);

bind('conflict', () =>
    api.buyTickets({
        ...demoOrder,
        event: 2,
        qty: 1
    })
);