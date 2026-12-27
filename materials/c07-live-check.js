import fs from 'node:fs';

import { createMemoryStore } from './memory-store.js';
import { createC07App } from '../server/c07-app.js';

import {
    CONTRACT,
    checkResponse
} from '../server/contract.js';

const data = JSON.parse(
    fs.readFileSync(
        new URL('./c07-events.json', import.meta.url),
        'utf8'
    )
);

const app = createC07App(
    createMemoryStore(data)
);

const server = app.listen(0, 'localhost');

await new Promise(resolve =>
    server.once('listening', resolve)
);

const base =
    'http://localhost:' +
    server.address().port +
    '/api/v1';

const good = {
    event: 3,
    qty: 2,
    buyer: 'Mari Maasikas',
    email: 'mari@example.ee'
};

const cases = [
    { ...good },
    { event: -1, qty: 0, buyer: 'M', email: 'x' },
    { ...good, event: 2, qty: 1 }
];

try {
    const results = [];

    for (const body of cases) {
        const response = await fetch(
            base + '/orders',
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(body)
            }
        );

        const result = await response.json();

        const headers = Object.fromEntries(
            response.headers.entries()
        );

        const errors = checkResponse(
            CONTRACT,
            '/orders',
            'POST',
            response.status,
            result,
            headers
        );

        results.push({
            status: response.status,

            location: response.headers.get('Location'),

            contract: errors.length === 0
                ? 'OK'
                : errors.join(', ')
        });

        console.log('Vastus:', result);
    }

    console.table(results);

} finally {
    server.close();
}