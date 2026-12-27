import * as L from '../server/contract.js';

import { on, finish } from './c07-check.js';

const EVENT = {
    id: 1,
    name: 'Sügiskontsert',
    venue: 'Vanemuine',
    start: '2030-10-04T19:00',
    seats: 420,
    sold: 118,
    price: 24
};

const ORDER = {
    id: 7001,
    event: 3,
    qty: 2,
    createdAt: '2026-09-06T10:00:00Z'
};

const schema = (name, body) =>
    L.checkSchema(L.CONTRACT, name, body);

const response = (path, method, code, body, headers) =>
    L.checkResponse(
        L.CONTRACT, path, method, code, body, headers
    );

on('Valid event', schema('Event', EVENT), []);

const { price, ...withoutPrice } = EVENT;

on(
    'Missing price',
    schema('Event', withoutPrice),
    ['puudub nõutud väli: price']
);

on(
    'Wrong type',
    schema('Event', { ...EVENT, seats: 'palju' }),
    ['seats: ootasin integer, sain string']
);

on(
    'Unexpected field',
    schema('Event', { ...EVENT, passwordHash: 'x' }),
    ['lepingus puuduv väli: passwordHash']
);

on('Integer as number', schema('Event', { ...EVENT, price: 24 }), []);

on(
    'Optional null',
    schema('Error', { err: 'x', code: 'Y', detail: null }),
    []
);

on(
    'Required null',
    schema('Event', { ...EVENT, price: null }),
    ['price: ootasin number, sain null']
);

on(
    'Unknown schema',
    schema('Missing', {}),
    ['tundmatu skeem: Missing']
);

console.log('Puuduv väli:', schema('Event', withoutPrice));

console.log(
    'Lisaväli:',
    schema('Event', { ...EVENT, passwordHash: 'x' })
);

on(
    'GET 200',
    response('/events/{id}', 'GET', 200, EVENT),
    []
);

on(
    'GET 404',
    response('/events/{id}', 'GET', 404, {
        err: 'Ei ole',
        code: 'NOT_FOUND'
    }),
    []
);

on(
    'Unknown status',
    response('/events/{id}', 'GET', 418, {}),
    ['lepingus ei ole vastust 418 teele GET /events/{id}']
);

on(
    'Unknown route',
    response('/password', 'GET', 200, {}),
    ['lepingus ei ole: GET /password']
);

on(
    'Missing Location',
    response('/orders', 'POST', 201, ORDER, {}),
    ['puudub nõutud päis: Location']
);

on(
    'With Location',
    response('/orders', 'POST', 201, ORDER, {
        location: '/api/orders/7001'
    }),
    []
);

console.log(
    '201 ilma Location:',
    response('/orders', 'POST', 201, ORDER, {})
);

const mock = L.createMock(L.CONTRACT, {
    Event: EVENT,

    List: {
        total: 0,
        page: 1,
        per: 20,
        pages: 1,
        rows: []
    },

    Order: ORDER
});

on('Mock code', mock('GET', '/events/{id}').code, 200);
on('Mock event', mock('GET', '/events/{id}').body.name, 'Sügiskontsert');
on('Mock order', mock('POST', '/orders').code, 201);
on('Mock missing', mock('GET', '/missing').code, 404);

on(
    'Mock contract',
    schema('Event', mock('GET', '/events/{id}').body),
    []
);

on('Response add', L.changeKind('response', 'add'), 'safe');
on('Response remove', L.changeKind('response', 'remove'), 'BREAKING');
on('Request optional', L.changeKind('request', 'add', false), 'safe');
on('Request required', L.changeKind('request', 'add', true), 'BREAKING');
on('Request remove', L.changeKind('request', 'remove'), 'BREAKING');
on('Type change', L.changeKind('type', 'update'), 'BREAKING');

const next = structuredClone(L.CONTRACT);

next.schemas.Event.fields.image = 'string';

next.schemas.NewOrder.fields.coupon = 'string';
next.schemas.NewOrder.required.push('coupon');

delete next.schemas.List.fields.pages;

next.schemas.Order.fields.receipt = 'string';
next.schemas.Order.required.push('receipt');

delete next.schemas.NewOrder.fields.note;

next.schemas.Event.fields.price = 'string';

const changes = L.compareContracts(
    L.CONTRACT,
    next
);

const find = (schemaName, field) =>
    changes.find(
        item => item.schema === schemaName && item.field === field
    );

on('Event image', find('Event', 'image').kind, 'safe');
on('Order coupon', find('NewOrder', 'coupon').kind, 'BREAKING');
on('List pages', find('List', 'pages').kind, 'BREAKING');
on('Order receipt', find('Order', 'receipt').kind, 'safe');
on('Order note', find('NewOrder', 'note').kind, 'BREAKING');
on('Event price', find('Event', 'price')?.kind, 'BREAKING');

on(
    'Breaking total',
    changes.filter(item => item.kind === 'BREAKING').length,
    4
);

console.table(changes);

finish();