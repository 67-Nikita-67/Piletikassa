import { createApp } from '../server/app.js';
import { createStore } from './store.js';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

let ok = 0;
const broken = [];

function on(name, actual, expected) {
    if (JSON.stringify(actual) === JSON.stringify(expected)) {
        ok++;
    } else {
        broken.push(
            name + ': sain ' +
            JSON.stringify(actual) +
            ', ootasin ' +
            JSON.stringify(expected)
        );
    }
}

setTimeout(() => {
    console.log('JOOKS RIPUB');
    process.exit(1);
}, 60000);

const DATA = JSON.parse(fs.readFileSync(
    fileURLToPath(new URL('./events.json', import.meta.url)),
    'utf8'
));

const logLines = [];

const store = createStore(DATA);

const app = createApp(store, {
    log: x => logLines.push(String(x))
});

const server = app.listen(0);

await new Promise(resolve =>
    server.once('listening', resolve)
);

const B = 'http://localhost:' + server.address().port;

async function J(route, settings) {
    const v = await fetch(B + route, settings);

    return {
        code: v.status,
        body: await v.json().catch(() => null),
        v
    };
}

function post(body) {
    return J('/api/orders', {
        method: 'POST',

        headers: {
            'Content-Type': 'application/json'
        },

        body: JSON.stringify(body)
    });
}

let r = await J('/api/events');

on('Nimekiri 200', r.code, 200);
on('Neli sündmust', r.body?.length, 4);

r = await J('/api/events?search=talve');

on('Search', r.body?.length, 1);

r = await J('/api/events/popular');

on('Popular 200', r.code, 200);
on('Üks populaarne', r.body.length, 1);

on(
    'Üks sündmus',
    (await J('/api/events/3')).body.name,
    'Improteater'
);

on('Olematu sündmus', (await J('/api/events/99')).code, 404);
on('Mitte-arv ID', (await J('/api/events/abc')).code, 400);

r = await post({
    event: 3,
    qty: 2
});

on('Ost 201', r.code, 201);
on('Location', r.v.headers.get('location'), '/api/orders/9001');

on(
    'Vigased väljad',
    (await post({ event: 'x' })).code,
    422
);

on(
    'Olematu event',
    (await post({ event: 99, qty: 1 })).code,
    422
);

on(
    'Kohti ei jätku',
    (await post({ event: 2, qty: 1 })).code,
    409
);

const orderUrl = B + '/api/orders/9001';

const deleted = await fetch(orderUrl, {
    method: 'DELETE'
});

on('Kustutamine 204', deleted.status, 204);
on('Tühi keha', (await deleted.text()).length, 0);

on(
    'Teine kustutus',
    (await fetch(orderUrl, {
        method: 'DELETE'
    })).status,
    404
);

r = await post({
    event: 3,
    qty: 1,
    note: 'x'.repeat(20000)
});

on('Liiga suur keha', r.code, 413);

on(
    'Server on elus',
    (await J('/api/events')).code,
    200
);

r = await J('/api/events/1', {
    method: 'PATCH',

    headers: {
        'Content-Type': 'application/json'
    },

    body: '{"price":30}'
});

on('PATCH 200', r.code, 200);
on('Hind muutus', r.body.price, 30);

const v = await fetch(B + '/api/health');

on('Health 200', v.status, 200);

on(
    'Request ID olemas',
    v.headers.get('x-request-id') !== null,
    true
);

const own = await fetch(B + '/api/health', {
    headers: {
        'X-Request-Id': 'minu-id'
    }
});

on(
    'Kliendi ID',
    own.headers.get('x-request-id'),
    'minu-id'
);

on('Logi olemas', logLines.length > 0, true);

on(
    'Logi sisaldab koodi ja aega',
    /GET \/api\/health 200 [\d.]+ ms/.test(logLines.at(-1)),
    true
);

r = await J('/unknown');

on('Tundmatu tee', r.code, 404);
on('404 JSON', r.body?.route, '/unknown');

server.close();

console.log(
    ok + ' kontrolli OK' +
    (broken.length ? ', ' + broken.length + ' KATKI' : '')
);

broken.forEach(x => console.log('!! ' + x));

process.exit(broken.length ? 1 : 0);