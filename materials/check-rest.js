import * as R from '../server/rest.js';

import { on, finish } from './c07-check.js';

on('Events', R.ROUTES.events, '/api/events');
on('Event', R.ROUTES.event(3), '/api/events/3');
on('Seatmap', R.ROUTES.seatmap(3), '/api/events/3/seatmap');
on('Cancellation', R.ROUTES.cancellation(7), '/api/orders/7/cancellation');

const routes = [
    R.ROUTES.events,
    R.ROUTES.event(1),
    R.ROUTES.seatmap(1),
    R.ROUTES.orders,
    R.ROUTES.order(1),
    R.ROUTES.cancellation(1)
];

const verbs = [
    'get', 'create', 'update', 'remove',
    'delete', 'add', 'cancel/'
];

on(
    'Tegusõnad',
    routes.filter(route => verbs.some(
        verb => (route.toLowerCase() + '/').includes(verb)
    )),
    []
);

on(
    'Ainsus',
    routes.filter(route => /\/event\/|\/order\//.test(route)),
    []
);

const methods = {
    events: ['GET', 'HEAD', 'OPTIONS', 'POST'],
    event: ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'PUT'],
    seatmap: ['GET', 'HEAD', 'OPTIONS'],
    orders: ['GET', 'HEAD', 'OPTIONS', 'POST'],
    order: ['GET', 'HEAD', 'OPTIONS', 'PUT'],
    cancellation: ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'POST']
};

on(
    'Kuus aadressi',
    Object.keys(R.ALLOWED).sort(),
    Object.keys(methods).sort()
);

for (const [name, expected] of Object.entries(methods)) {
    on(
        name,
        [...R.ALLOWED[name]].sort(),
        expected
    );
}

const existing = {
    id: 3,
    name: 'Improteater',
    venue: 'Von Krahl',
    price: 15,
    note: 'vana'
};

const put = R.applyPut(existing, {
    name: 'Uus',
    venue: 'X',
    price: 20
});

on('PUT eemaldab välja', put.note, undefined);
on('PUT id', put.id, 3);

on(
    'PUT ei muuda id',
    R.applyPut(existing, { id: 99, name: 'Uus' }).id,
    3
);

const patch = R.applyPatch(existing, { price: 20 });

on('PATCH säilitab note', patch.note, 'vana');
on('PATCH price', patch.price, 20);

on(
    'PATCH ei muuda id',
    R.applyPatch(existing, { id: 99 }).id,
    3
);

on(
    'PUT idempotentsus',
    R.applyPut(
        R.applyPut(existing, { name: 'A' }),
        { name: 'A' }
    ),
    R.applyPut(existing, { name: 'A' })
);

console.log('Algne:', existing);
console.log('PUT:', put);
console.log('PATCH:', patch);

const expectedStatus = {
    brokenJson: 400,
    negativeCount: 422,
    unknownEventInOrder: 422,
    eventGone: 404,
    seatTaken: 409,
    tooManyTickets: 409,
    cancelledTwice: 409,
    noLogin: 401,
    notOrganizer: 403
};

on(
    'Üheksa olukorda',
    Object.keys(R.STATUS).sort(),
    Object.keys(expectedStatus).sort()
);

for (const [name, code] of Object.entries(expectedStatus)) {
    on(name, R.STATUS[name], code);
}

console.table(R.STATUS);

on('Broken JSON', R.inputCode(false, false), 400);
on('Invalid input', R.inputCode(true, false), 422);
on('Valid input', R.inputCode(true, true), null);

const res = {
    code: 0,
    headers: {},
    body: null,

    status(code) {
        this.code = code;
        return this;
    },

    set(name, value) {
        this.headers[name] = value;
        return this;
    },

    json(body) {
        this.body = body;
        return this;
    }
};

R.wrongMethod(res, R.ALLOWED.seatmap);

on('405', res.code, 405);

on(
    'Allow',
    res.headers.Allow,
    R.ALLOWED.seatmap.join(', ')
);

console.log('Wrong method:', res.code);
console.log('Allow:', res.headers.Allow);

on('Version events', R.versioned('/api/events'), '/api/v1/events');

on(
    'Version order',
    R.versioned('/api/orders/7'),
    '/api/v1/orders/7'
);

console.log('Versioned:', R.versioned('/api/events'));

finish();