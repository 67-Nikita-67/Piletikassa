import * as V from '../server/validate.js';

import { ServiceError } from '../server/layers.js';

import { on, finish } from './c07-check.js';

const HEALTHY = {
    event: 3,
    qty: 2,
    buyer: 'Mari Maasikas',
    email: 'mari@example.ee'
};

const order = body => V.OrderSchema.safeParse(body);
const query = body => V.ListQuery.safeParse(body);

function broken1(change) {
    const result = order({
        ...HEALTHY,
        ...change
    });

    return result.success
        ? null
        : Object.keys(V.zodFields(result.error));
}

on('Valid order', order(HEALTHY).success, true);

on(
    'Trim buyer',
    order({ ...HEALTHY, buyer: '  Mari  ' }).data.buyer,
    'Mari'
);

on('Qty zero', broken1({ qty: 0 }), ['qty']);
on('Qty 11', broken1({ qty: 11 }), ['qty']);
on('Qty decimal', broken1({ qty: 1.5 }), ['qty']);
on('Bad email', broken1({ email: 'mari' }), ['email']);
on('Short buyer', broken1({ buyer: 'M' }), ['buyer']);

const { email, ...withoutEmail } = HEALTHY;

on(
    'Missing email',
    Object.keys(V.zodFields(order(withoutEmail).error)),
    ['email']
);

on(
    'Unknown field',
    order({ ...HEALTHY, role: 'admin' }).success,
    false
);

on('String qty', broken1({ qty: '2' }), ['qty']);

const many = order({
    event: -1,
    qty: 0,
    buyer: 'M',
    email: 'x'
});

const manyFields = V.zodFields(many.error);

on(
    'All errors',
    Object.keys(manyFields).sort(),
    ['buyer', 'email', 'event', 'qty']
);

console.log('Kõik vead korraga:');
console.table(manyFields);

let r = query({
    page: '3',
    per: '10',
    min_price: '20'
});

on('Page', r.data.page, 3);
on('Per', r.data.per, 10);
on('Min price', r.data.min_price, 20);
on('Strip', query({ page: '1', password: 'x' }).data.password, undefined);

on('Max per', query({ per: '500' }).data?.per, 100);
on('Invalid page', query({ page: 'abc' }).data?.page, 1);
on('Negative page', query({ page: '-5' }).data?.page, 1);
on('Zero per', query({ per: '0' }).data?.per, 20);

on('Invalid filter', query({ min_price: 'abc' }).success, false);
on('Invalid sort', query({ sort: 'password' }).success, false);
on('Free sorting', query({ sort: '-free' }).success, true);

on(
    'Free filter',
    query({ free_at_least: '100' }).data?.free_at_least,
    100
);

on('Empty change', V.EventChange.safeParse({}).success, false);
on('One change', V.EventChange.safeParse({ price: 30 }).success, true);
on('Negative price', V.EventChange.safeParse({ price: -1 }).success, false);

const shape = V.errorShape(
    'INVALID_INPUT',
    'Vigane sisend',
    { fields: { email: 'vale' } }
);

on('Error code', shape.code, 'INVALID_INPUT');
on('Error fields', shape.fields.email, 'vale');

on(
    'Empty fields',
    V.errorShape('NOT_FOUND', 'Ei ole').fields,
    undefined
);

on('Invalid code', V.ERROR_CODES.INVALID_INPUT, 422);
on('Not found code', V.ERROR_CODES.NOT_FOUND, 404);

function res() {
    return {
        code: 200,
        body: null,

        status(code) {
            this.code = code;
            return this;
        },

        json(body) {
            this.body = body;
            return this;
        }
    };
}

let nextCalled = false;

const req = {
    body: {
        ...HEALTHY,
        buyer: '  Mari  ',
        role: 'admin'
    }
};

V.validate(V.OrderSchema)(
    req,
    res(),
    () => { nextCalled = true; }
);

on('Strict middleware', nextCalled, false);

nextCalled = false;

const req2 = {
    body: {
        ...HEALTHY,
        buyer: '  Mari  '
    }
};

console.log('Enne:', JSON.stringify(req2.body.buyer));

V.validate(V.OrderSchema)(
    req2,
    res(),
    () => { nextCalled = true; }
);

on('Valid middleware', nextCalled, true);
on('Replaced body', req2.body.buyer, 'Mari');

console.log('Pärast:', JSON.stringify(req2.body.buyer));

const r3 = res();
let called = false;

V.validate(V.OrderSchema)(
    { body: { qty: 0 } },
    r3,
    () => { called = true; }
);

on('Invalid 422', r3.code, 422);
on('Next not called', called, false);
on('Invalid error shape', r3.body.code, 'INVALID_INPUT');

const handler = V.serviceErrorHandler();

const r4 = res();

handler(
    new ServiceError('not_found', 'Ei ole', { id: 9 }),
    {},
    r4,
    () => {}
);

on('Unified 404', [r4.code, r4.body], [
    404,
    {
        err: 'Ei ole',
        code: 'NOT_FOUND',
        detail: { id: 9 }
    }
]);

const r5 = res();

handler(
    new ServiceError('forbidden', 'Ei tohi'),
    {},
    r5,
    () => {}
);

on(
    'Unified 403',
    [r5.code, r5.body.code],
    [403, 'FORBIDDEN']
);

let passed = null;

handler(
    new TypeError('bug'),
    {},
    res(),
    error => { passed = error.constructor.name; }
);

on('Unknown error', passed, 'TypeError');

on(
    'Control chars',
    V.cleanText(
        '  S' + String.fromCharCode(0) +
        'ügis' + String.fromCharCode(27) + '  '
    ),
    'Sügis'
);

on(
    'HTML remains',
    V.cleanText('<b>Sügis</b>'),
    '<b>Sügis</b>'
);

on(
    'Newline remains',
    V.cleanText('Ratastool\r\nrida 3'),
    'Ratastool\nrida 3'
);

console.log('Veakuju:', r4.body);
console.log('HTML:', V.cleanText('<b>Sügis</b>'));
console.log('Mitmerealine:', V.cleanText('Ratastool\r\nrida 3'));

finish();