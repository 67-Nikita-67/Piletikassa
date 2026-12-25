import * as P from '../server/plain.js';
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

const healthy = {
    PORT: '3006',
    DB_URL: 'mysql://x',
    SESSION_SECRET: 's'
};

on('Terve keskkond', P.readConfig(healthy).port, 3006);

on(
    'Vaikeport',
    P.readConfig({
        DB_URL: 'x',
        SESSION_SECRET: 's'
    }).port,
    3006
);

on('Vaikelaad', P.readConfig(healthy).kind, 'development');

function missing(env) {
    try {
        P.readConfig(env);
        return null;
    } catch (error) {
        return error.message;
    }
}

on(
    'Puuduv DB_URL',
    missing({ SESSION_SECRET: 's' }),
    'Puuduvad keskkonnamuutujad: DB_URL'
);

on(
    'Kaks puudujat',
    missing({}),
    'Puuduvad keskkonnamuutujad: DB_URL, SESSION_SECRET'
);

on(
    'Tühi sõne',
    missing({ DB_URL: '', SESSION_SECRET: 's' }),
    'Puuduvad keskkonnamuutujad: DB_URL'
);

let thrown = null;

try {
    P.readConfig({
        ...healthy,
        PORT: '99999'
    });
} catch (error) {
    thrown = error.constructor.name;
}

on('Vigane port', thrown, 'RangeError');

const log = P.configForLog(P.readConfig(healthy));

on('DB_URL peidetud', log.databaseUrl, '***');
on('Saladus peidetud', log.sessionKey, '***');
on('Port nähtav', log.port, 3006);

on('Täpne tee', P.match('/api/events', '/api/events'), {});
on('Parameeter', P.match('/api/events/:id', '/api/events/3'), { id: '3' });
on('Vale pikkus', P.match('/api/events/:id', '/api/events'), null);
on('Vale segment', P.match('/api/orders/:id', '/api/events/3'), null);

on(
    'Kaks parameetrit',
    P.match('/api/:what/:id', '/api/orders/7'),
    { what: 'orders', id: '7' }
);

on(
    'URL kodeering',
    P.match('/api/:name', '/api/S%C3%BCgis'),
    { name: 'Sügis' }
);

const server = P.makeServer(DATA);

await new Promise(resolve => server.listen(0, resolve));

const B = 'http://localhost:' + server.address().port;

const v1 = await fetch(B + '/api/events');

on('Nimekiri 200', v1.status, 200);
on('Neli sündmust', (await v1.json()).length, 4);

on(
    'Content-Type',
    v1.headers.get('content-type').startsWith('application/json'),
    true
);

on(
    'Content-Length',
    v1.headers.get('content-length') !== null,
    true
);

const event = await fetch(B + '/api/events/3');

on('Üks sündmus', (await event.json()).name, 'Improteater');

on('Olematu sündmus', (await fetch(B + '/api/events/99')).status, 404);
on('Tundmatu tee', (await fetch(B + '/unknown')).status, 404);

function post(body) {
    return fetch(B + '/api/orders', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body
    });
}

const v2 = await post(JSON.stringify({
    event: 3,
    qty: 2
}));

on('Ost 201', v2.status, 201);
on('Location', v2.headers.get('location'), '/api/orders/9001');

on('Puuduv väli', (await post('{}')).status, 422);
on('Vigane JSON', (await post('{broken')).status, 400);

const v3 = await post(JSON.stringify({
    event: 1,
    junk: 'x'.repeat(1200000)
})).catch(() => ({
    status: 'aborted'
}));

on(
    'Liiga suur keha',
    [413, 'aborted'].includes(v3.status),
    true
);

on(
    'Server on elus',
    (await fetch(B + '/api/events')).status,
    200
);

server.close();

console.log(
    ok + ' kontrolli OK' +
    (broken.length ? ', ' + broken.length + ' KATKI' : '')
);

broken.forEach(x => console.log('!! ' + x));

process.exit(broken.length ? 1 : 0);