import fs from 'node:fs/promises';

import { createMemoryStore } from './memory-store.js';

import { createC07App } from '../server/c07-app.js';

import {
    baseUrl,
    corsOptions,
    corsMiddleware
} from '../server/connection.js';

const events = JSON.parse(
    await fs.readFile(
        new URL('./c07-events.json', import.meta.url),
        'utf8'
    )
);

const port = Number(process.env.PORT ?? 3007);

const store = createMemoryStore(events);

const settings = corsOptions(process.env);

const apiBase = baseUrl({
    ...process.env,

    PORT: String(port),

    API_URL: process.env.API_URL ?? '/api/v1'
});

const app = createC07App(store, {
    apiBase,
    corsMiddleware: corsMiddleware(settings)
});

app.listen(port, 'localhost', () => {
    console.log(
        'C07: http://localhost:' + port
    );

    console.log('API_URL:', apiBase);
    console.log('CORS:', settings.origins);
});