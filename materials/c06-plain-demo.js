import {
    readConfig,
    configForLog,
    makeServer
} from '../server/plain.js';

import { readEvents } from '../server/env.js';

const healthy = {
    PORT: '3006',
    DB_URL: 'mysql://localhost/demo',
    SESSION_SECRET: 'demo-secret'
};

const cases = [
    {
        name: 'Puuduv DB_URL',
        env: {
            SESSION_SECRET: 'demo'
        }
    },
    {
        name: 'Kaks puuduvat muutujat',
        env: {}
    },
    {
        name: 'Vigane PORT',
        env: {
            ...healthy,
            PORT: '99999'
        }
    }
];

for (const test of cases) {
    try {
        readConfig(test.env);
    } catch (error) {
        console.log(
            test.name,
            '->',
            error.name,
            error.message
        );
    }
}

console.log(
    'Konfiguratsioon:',
    configForLog(readConfig())
);

const events = await readEvents(
    new URL('./events.json', import.meta.url)
);

const server = makeServer(events);

await new Promise(resolve => {
    server.listen(0, resolve);
});

const base = 'http://localhost:' +
    server.address().port;

const normal = await fetch(
    base + '/api/events'
);

console.log('GET enne:', normal.status);

await normal.text();

try {
    const response = await fetch(
        base + '/api/orders',
        {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                event: 1,
                qty: 1,
                junk: 'x'.repeat(1200000)
            })
        }
    );

    console.log(
        '1,2 MB keha:',
        response.status
    );

    await response.text();
} catch {
    console.log('1,2 MB keha: aborted');
}

const after = await fetch(
    base + '/api/events'
);

console.log('GET pärast:', after.status);

await after.text();

server.close();