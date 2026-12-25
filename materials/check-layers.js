import * as K from '../server/layers.js';

import {
    createMemoryStore,
    createCountingStore
} from './memory-store.js';

import fs from 'node:fs';

import { on, finish } from './c07-check.js';

const DATA = JSON.parse(fs.readFileSync(
    new URL('./c07-events.json', import.meta.url),
    'utf8'
));

const at = iso => ({
    now: () => new Date(iso)
});

const BEFORE_ALL = at('2030-09-01T12:00');

const fresh = () =>
    K.createEventService(
        createMemoryStore(DATA),
        BEFORE_ALL
    );

async function err(fn) {
    try {
        await fn();
        return null;
    } catch (error) {
        return {
            cls: error.constructor.name,
            kind: error.kind
        };
    }
}

let t = fresh();

on('List', (await t.list()).length, 4);
on('Search', (await t.list({ search: 'talve' })).length, 1);
on('One', (await t.one(3)).name, 'Improteater');

on('Not found', await err(() => t.one(99)), {
    cls: 'ServiceError',
    kind: 'not_found'
});

on('Ost', (await t.buy(3, 2)).qty, 2);
on('Seats gone', (await err(() => t.buy(2, 1)))?.kind, 'conflict');

const service = clock =>
    K.createEventService(createMemoryStore(DATA), clock);

on(
    'Enne algust',
    (await service(at('2030-10-04T18:59')).buy(1, 1)).qty,
    1
);

on(
    'Pärast algust',
    (await err(() => service(at('2030-10-04T19:01')).buy(1, 1)))?.kind,
    'conflict'
);

const past = createMemoryStore([{
    id: 50,
    name: 'Kevadkontsert',
    venue: 'X',
    start: '2020-01-01T19:00',
    seats: 100,
    sold: 0,
    price: 10
}]);

on(
    'Vaikimisi kell',
    (await err(() => K.createEventService(past).buy(50, 1)))?.kind,
    'conflict'
);

t = fresh();

on(
    'No user',
    (await err(() => t.update(1, { price: 30 }, null)))?.kind,
    'unauthenticated'
);

on(
    'Buyer forbidden',
    (await err(() => t.update(1, { price: 30 }, { role: 'buyer' })))?.kind,
    'forbidden'
);

on(
    'Organizer',
    (await t.update(1, { price: 30 }, { role: 'organizer' })).price,
    30
);

const counting = createCountingStore(
    createMemoryStore(DATA)
);

const measured = K.createEventService(
    counting,
    BEFORE_ALL
);

await measured.buy(3, 1);

console.table({
    findById: counting.callsNamed('findById'),
    addOrder: counting.callsNamed('addOrder'),
    findAll: counting.callsNamed('findAll')
});

on('findById', counting.callsNamed('findById'), 1);
on('addOrder', counting.callsNamed('addOrder'), 1);
on('findAll', counting.callsNamed('findAll'), 0);

function fakeRes() {
    return {
        code: 200,
        body: null,
        loc: null,

        status(code) {
            this.code = code;
            return this;
        },

        location(loc) {
            this.loc = loc;
            return this;
        },

        json(body) {
            this.body = body;
            return this;
        }
    };
}

const controller = K.createEventsController(fresh());

let res = fakeRes();

await controller.list({ query: {} }, res);

on('Controller list', res.body.length, 4);

res = fakeRes();

await controller.buy({
    params: { id: '3' },
    body: { qty: 2 }
}, res);

on('Controller 201', res.code, 201);
on('Location', res.loc, '/api/orders/7001');

console.table(K.KIND_TO_CODE);

on('Not found code', K.KIND_TO_CODE.not_found, 404);
on('Conflict code', K.KIND_TO_CODE.conflict, 409);
on('Invalid code', K.KIND_TO_CODE.invalid, 422);
on('Unauthenticated code', K.KIND_TO_CODE.unauthenticated, 401);
on('Forbidden code', K.KIND_TO_CODE.forbidden, 403);

const handler = K.serviceErrorHandler();

let passed = null;

handler(
    new TypeError('bug'),
    {},
    fakeRes(),
    error => { passed = error.constructor.name; }
);

console.log('Tundmatu viga edasi:', passed);

on('Unknown error', passed, 'TypeError');

res = fakeRes();

handler(
    new K.ServiceError('not_found', 'Ei ole', { id: 9 }),
    {},
    res,
    () => {}
);

on('Service error code', res.code, 404);
on('Service error detail', res.body.detail, { id: 9 });

finish();